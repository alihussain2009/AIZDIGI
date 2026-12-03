import { BadRequestException, HttpException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { FilePurpose, UserRole } from '@prisma/client';
import { AuditService } from '../src/audit/audit.module';
import { RateLimitGuard } from '../src/common/rate-limit.guard';
import { FilesService } from '../src/storage/files.service';
import type { StorageProvider } from '../src/storage/storage.provider';

describe('Prompt 2 Security & Storage Unit Tests', () => {
  describe('RateLimitGuard scoped isolation (Business vs Freelancer 429 fix)', () => {
    it('isolates register buckets by (ip + role) and login buckets by (ip + email) with Retry-After metadata', () => {
      const reflector = new Reflector();
      const guard = new RateLimitGuard(reflector);

      class DummyReg {
        handler() {}
      }
      const makeContext = (body: Record<string, unknown>, scope: 'ip_role' | 'ip_email', max = 2) => {
        const headers: Record<string, string> = {};
        const handler = DummyReg.prototype.handler;
        jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue({
          max,
          windowMs: 60_000,
          keyPrefix: scope === 'ip_role' ? 'auth_register' : 'auth_login',
          scope,
          globalIpMax: 20,
        });
        return {
          getHandler: () => handler,
          getClass: () => DummyReg,
          switchToHttp: () => ({
            getRequest: () => ({
              ip: '127.0.0.1',
              body,
              header: () => undefined,
              socket: { remoteAddress: '127.0.0.1' },
            }),
            getResponse: () => ({
              setHeader: (k: string, v: string) => {
                headers[k] = v;
              },
              headers,
            }),
          }),
          headers,
        } as any;
      };

      // Exhaust Business registration limit (max 2)
      expect(guard.canActivate(makeContext({ role: 'business' }, 'ip_role', 2))).toBe(true);
      expect(guard.canActivate(makeContext({ role: 'business' }, 'ip_role', 2))).toBe(true);
      let busErr: HttpException | null = null;
      try {
        guard.canActivate(makeContext({ role: 'business' }, 'ip_role', 2));
      } catch (e) {
        busErr = e as HttpException;
      }
      expect(busErr?.getStatus()).toBe(429);
      expect((busErr?.getResponse() as any)?.details?.retryAfterSeconds).toBeGreaterThan(0);

      // Freelancer registration on SAME IP is NOT blocked!
      expect(guard.canActivate(makeContext({ role: 'freelancer' }, 'ip_role', 2))).toBe(true);
      expect(guard.canActivate(makeContext({ role: 'freelancer' }, 'ip_role', 2))).toBe(true);

      // Exhaust Login limit for business email on same IP
      expect(guard.canActivate(makeContext({ email: 'biz@test.com' }, 'ip_email', 2))).toBe(true);
      expect(guard.canActivate(makeContext({ email: 'biz@test.com' }, 'ip_email', 2))).toBe(true);
      expect(() => guard.canActivate(makeContext({ email: 'biz@test.com' }, 'ip_email', 2))).toThrow(HttpException);

      // Freelancer email login on SAME IP succeeds cleanly
      expect(guard.canActivate(makeContext({ email: 'pro@test.com' }, 'ip_email', 2))).toBe(true);
    });
  });

  describe('FilesService MIME, Extension, and Magic-Byte Security Validation', () => {
    function createFilesService() {
      const savedBuffers = new Map<string, Buffer>();
      const storageMock: StorageProvider = {
        saveBuffer: jest.fn(async ({ relativePath, buffer }) => {
          savedBuffers.set(relativePath, buffer);
        }),
        readStream: jest.fn(),
        exists: jest.fn(async (p) => savedBuffers.has(p)),
        deleteObject: jest.fn(async (p) => {
          savedBuffers.delete(p);
        }),
      };

      const prismaMock: any = {
        storedFile: {
          create: jest.fn(async ({ data }: any) => ({
            id: 'file-uuid-1',
            createdAt: new Date(),
            ...data,
          })),
        },
        auditLog: {
          create: jest.fn(async () => undefined),
        },
      };

      const audit = new AuditService(prismaMock);
      const service = new FilesService(prismaMock, audit, storageMock);
      return { service, storageMock, savedBuffers };
    }

    const user: any = {
      id: 'user-1',
      email: 'pro@test.com',
      fullName: 'Pro User',
      role: UserRole.FREELANCER,
    };

    it('rejects blocked executable/script formats and spoofed PNG magic bytes', async () => {
      const { service } = createFilesService();

      await expect(
        service.uploadPrivateFile(user, FilePurpose.PORTFOLIO_WORK, {
          originalName: 'malware.exe',
          mimeType: 'application/octet-stream',
          size: 100,
          buffer: Buffer.from('MZ\x90\x00'),
        })
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.uploadPrivateFile(user, FilePurpose.PORTFOLIO_WORK, {
          originalName: 'xss.svg',
          mimeType: 'image/svg+xml',
          size: 40,
          buffer: Buffer.from('<svg onload="alert(1)"/>'),
        })
      ).rejects.toThrow(BadRequestException);

      // Spoofed executable pretending to be PNG
      await expect(
        service.uploadPrivateFile(user, FilePurpose.PORTFOLIO_WORK, {
          originalName: 'fake.png',
          mimeType: 'image/png',
          size: 64,
          buffer: Buffer.from('MZ\x90\x00this-is-not-png'),
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('accepts valid PNG signature and hides internal filesystem path in API DTO', async () => {
      const { service, savedBuffers } = createFilesService();
      const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);

      const dto: any = await service.uploadPrivateFile(user, FilePurpose.PORTFOLIO_WORK, {
        originalName: '../../secret/portfolio.png',
        mimeType: 'image/png',
        size: validPng.length,
        buffer: validPng,
      });

      expect(dto.id).toBe('file-uuid-1');
      expect(dto.originalName).toBe('portfolio.png'); // basename stripped path traversal
      expect(dto.relativePath).toBeUndefined(); // private storage path NEVER exposed
      expect(dto.downloadUrl).toBe('/api/v1/files/file-uuid-1/download');
      expect(savedBuffers.size).toBe(1);
    });
  });
});
