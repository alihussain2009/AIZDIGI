import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { FilePurpose, UserRole, VerificationStatus } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { AuditService } from '../audit/audit.module';
import { sha256Hex } from '../common/crypto.util';
import type { SafeUserEntity } from '../common/decorators';
import { PrismaService } from '../prisma/prisma.service';
import { STORAGE_PROVIDER, type StorageProvider } from './storage.provider';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

interface AllowedMimeRule {
  extensions: string[];
  signatureCheck?: (buf: Buffer) => boolean;
}

const isZipContainer = (buf: Buffer) =>
  buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && (buf[2] === 0x03 || buf[2] === 0x05);

const isPdf = (buf: Buffer) => buf.subarray(0, 5).toString('ascii') === '%PDF-';

const isPng = (buf: Buffer) =>
  buf.length >= 8 &&
  buf[0] === 0x89 &&
  buf[1] === 0x50 &&
  buf[2] === 0x4e &&
  buf[3] === 0x47 &&
  buf[4] === 0x0d &&
  buf[5] === 0x0a &&
  buf[6] === 0x1a &&
  buf[7] === 0x0a;

const isJpeg = (buf: Buffer) => buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;

const isWebp = (buf: Buffer) =>
  buf.length >= 12 &&
  buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
  buf.subarray(8, 12).toString('ascii') === 'WEBP';

const isGif = (buf: Buffer) => {
  const header = buf.subarray(0, 6).toString('ascii');
  return header === 'GIF87a' || header === 'GIF89a';
};

const isSafePlainText = (buf: Buffer) => {
  if (buf.length >= 2 && buf[0] === 0x4d && buf[1] === 0x5a) return false; // PE/MZ executable
  if (buf.subarray(0, 4).toString('hex') === '7f454c46') return false; // ELF
  if (buf.subarray(0, 2).toString('ascii') === '#!') return false; // shell script
  return !buf.subarray(0, 512).includes(0x00); // reject binary NUL disguised as text
};

const ALLOWED_MIME_MAP: Record<string, AllowedMimeRule> = {
  'image/png': { extensions: ['.png'], signatureCheck: isPng },
  'image/jpeg': { extensions: ['.jpg', '.jpeg'], signatureCheck: isJpeg },
  'image/webp': { extensions: ['.webp'], signatureCheck: isWebp },
  'image/gif': { extensions: ['.gif'], signatureCheck: isGif },
  'application/pdf': { extensions: ['.pdf'], signatureCheck: isPdf },
  'application/zip': { extensions: ['.zip'], signatureCheck: isZipContainer },
  'application/x-zip-compressed': { extensions: ['.zip'], signatureCheck: isZipContainer },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': {
    extensions: ['.docx'],
    signatureCheck: isZipContainer,
  },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': {
    extensions: ['.xlsx'],
    signatureCheck: isZipContainer,
  },
  'text/plain': { extensions: ['.txt', '.md'], signatureCheck: isSafePlainText },
  'text/csv': { extensions: ['.csv'], signatureCheck: isSafePlainText },
  'text/markdown': { extensions: ['.md'], signatureCheck: isSafePlainText },
};

const BLOCKED_EXTENSIONS = new Set([
  '.exe',
  '.dll',
  '.bat',
  '.cmd',
  '.ps1',
  '.sh',
  '.msi',
  '.vbs',
  '.js',
  '.mjs',
  '.cjs',
  '.html',
  '.htm',
  '.svg',
  '.php',
  '.jar',
]);

export interface UploadMetadataInput {
  originalName: string;
  mimeType: string;
  size: number;
  buffer: Buffer;
}

@Injectable()
export class FilesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider
  ) {}

  async uploadPrivateFile(
    ownerUser: SafeUserEntity,
    purpose: FilePurpose,
    file: UploadMetadataInput
  ) {
    if (!file || !file.buffer || file.size <= 0) {
      throw new BadRequestException({
        code: 'EMPTY_FILE',
        message: 'Uploaded file cannot be empty.',
      });
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new BadRequestException({
        code: 'FILE_TOO_LARGE',
        message: 'Uploaded file exceeds the 10 MB size limit.',
      });
    }

    const baseName = path.basename(file.originalName || 'upload');
    const ext = path.extname(baseName).toLowerCase();
    if (!ext || BLOCKED_EXTENSIONS.has(ext)) {
      throw new BadRequestException({
        code: 'UNSAFE_FILE_TYPE',
        message: 'This file extension is blocked for security reasons.',
      });
    }

    const normalizedMime = (file.mimeType || '').toLowerCase().split(';')[0].trim();
    const rule = ALLOWED_MIME_MAP[normalizedMime];
    if (!rule || !rule.extensions.includes(ext)) {
      throw new BadRequestException({
        code: 'UNSUPPORTED_FILE_FORMAT',
        message: 'Supported formats: PNG, JPEG, WebP, GIF, PDF, DOCX, XLSX, ZIP, TXT, CSV, and MD.',
      });
    }

    if (rule.signatureCheck && !rule.signatureCheck(file.buffer)) {
      throw new BadRequestException({
        code: 'FILE_SIGNATURE_MISMATCH',
        message: 'The uploaded file content does not match its declared file type.',
      });
    }

    const storedFilename = `${randomUUID()}${ext}`;
    const now = new Date();
    const yyyyMm = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const relativePath = `${purpose.toLowerCase()}/${yyyyMm}/${storedFilename}`;
    const sha256 = sha256Hex(file.buffer.toString('latin1'));

    await this.storage.saveBuffer({ relativePath, buffer: file.buffer });

    try {
      const record = await this.prisma.storedFile.create({
        data: {
          ownerUserId: ownerUser.id,
          purpose,
          originalName: baseName.slice(0, 255),
          storedFilename,
          relativePath,
          mimeType: normalizedMime,
          sizeBytes: file.size,
          sha256,
        },
      });

      await this.audit.log({
        actorUserId: ownerUser.id,
        action: 'FILE_UPLOADED',
        entityType: 'stored_file',
        entityId: record.id,
        metadata: {
          purpose: record.purpose,
          mimeType: record.mimeType,
          sizeBytes: record.sizeBytes,
        },
      });

      return this.serializeSafeFile(record);
    } catch (err) {
      await this.storage.deleteObject(relativePath);
      throw err;
    }
  }

  async getAuthorizedDownload(fileId: string, requester: SafeUserEntity) {
    const file = await this.prisma.storedFile.findUnique({
      where: { id: fileId },
      include: {
        portfolioItems: {
          include: {
            freelancer: {
              select: { userId: true, verificationStatus: true, isPublished: true },
            },
          },
        },
        certifications: {
          include: {
            freelancer: {
              select: { userId: true, verificationStatus: true, isPublished: true },
            },
          },
        },
        verificationDocs: {
          select: { userId: true },
        },
        hiringAttachments: {
          include: {
            business: { select: { ownerUserId: true } },
            freelancer: { select: { userId: true } },
          },
        },
        proposalAttachs: {
          include: {
            hiringRequest: {
              include: {
                business: { select: { ownerUserId: true } },
                freelancer: { select: { userId: true } },
              },
            },
          },
        },
        deliverables: {
          include: {
            project: {
              include: {
                business: { select: { ownerUserId: true } },
                freelancer: { select: { userId: true } },
              },
            },
          },
        },
        messageAttachments: {
          include: {
            conversation: {
              include: {
                participants: { select: { userId: true } },
              },
            },
          },
        },
      },
    });

    if (!file) {
      throw new NotFoundException({
        code: 'FILE_NOT_FOUND',
        message: 'Requested file does not exist.',
      });
    }

    const authorized = this.isUserAuthorizedToRead(file, requester);
    if (!authorized) {
      throw new ForbiddenException({
        code: 'FILE_ACCESS_DENIED',
        message: 'You do not have permission to access this file.',
      });
    }

    const stream = await this.storage.readStream(file.relativePath);
    return {
      stream,
      file: this.serializeSafeFile(file),
    };
  }

  serializeSafeFile(file: {
    id: string;
    purpose: FilePurpose;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    createdAt: Date;
  }) {
    return {
      id: file.id,
      purpose: file.purpose,
      originalName: file.originalName,
      mimeType: file.mimeType,
      sizeBytes: file.sizeBytes,
      downloadUrl: `/api/v1/files/${file.id}/download`,
      createdAt: file.createdAt.toISOString(),
    };
  }

  private isUserAuthorizedToRead(file: any, requester: SafeUserEntity): boolean {
    if (file.ownerUserId === requester.id) {
      return true;
    }

    // Admin may inspect verification / portfolio / certification files for verification review only
    if (
      requester.role === UserRole.ADMIN &&
      (file.purpose === FilePurpose.VERIFICATION_DOC ||
        file.purpose === FilePurpose.PORTFOLIO_WORK ||
        file.purpose === FilePurpose.CERTIFICATION_DOC)
    ) {
      return true;
    }

    // Portfolio & certification files of APPROVED published freelancers are visible in marketplace
    if (
      file.portfolioItems?.some(
        (p: any) =>
          p.freelancer?.verificationStatus === VerificationStatus.APPROVED &&
          p.freelancer?.isPublished === true
      ) ||
      file.certifications?.some(
        (c: any) =>
          c.freelancer?.verificationStatus === VerificationStatus.APPROVED &&
          c.freelancer?.isPublished === true
      )
    ) {
      return true;
    }

    // Hiring & proposal attachments: only business owner or target freelancer
    if (
      file.hiringAttachments?.some(
        (h: any) => h.business?.ownerUserId === requester.id || h.freelancer?.userId === requester.id
      ) ||
      file.proposalAttachs?.some(
        (p: any) =>
          p.hiringRequest?.business?.ownerUserId === requester.id ||
          p.hiringRequest?.freelancer?.userId === requester.id
      )
    ) {
      return true;
    }

    // Project deliverables: only business owner or freelancer on the project
    if (
      file.deliverables?.some(
        (d: any) =>
          d.project?.business?.ownerUserId === requester.id ||
          d.project?.freelancer?.userId === requester.id
      )
    ) {
      return true;
    }

    // Message attachments: strictly explicit conversation participants
    if (
      file.messageAttachments?.some((m: any) =>
        m.conversation?.participants?.some((part: any) => part.userId === requester.id)
      )
    ) {
      return true;
    }

    return false;
  }
}
