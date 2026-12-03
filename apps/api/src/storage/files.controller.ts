import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { FilePurpose } from '@prisma/client';
import { IsEnum } from 'class-validator';
import type { Response } from 'express';
import { CsrfGuard } from '../common/csrf.guard';
import { CurrentUser, RateLimit, type SafeUserEntity } from '../common/decorators';
import { RateLimitGuard } from '../common/rate-limit.guard';
import { SessionAuthGuard } from '../common/session-auth.guard';
import { FilesService } from './files.service';

export class UploadFilePurposeDto {
  @IsEnum(FilePurpose, { message: 'Valid file purpose is required.' })
  purpose!: FilePurpose;
}

@Controller('files')
@UseGuards(SessionAuthGuard, RateLimitGuard)
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post('upload')
  @UseGuards(CsrfGuard)
  @RateLimit({ max: 30, windowMs: 15 * 60 * 1000, keyPrefix: 'file_upload', scope: 'user' })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 },
    })
  )
  async upload(
    @CurrentUser() user: SafeUserEntity,
    @Body() dto: UploadFilePurposeDto,
    @UploadedFile() uploaded?: Express.Multer.File
  ) {
    if (!uploaded) {
      throw new BadRequestException({
        code: 'FILE_REQUIRED',
        message: 'Please choose a file to upload.',
      });
    }
    const file = await this.filesService.uploadPrivateFile(user, dto.purpose, {
      originalName: uploaded.originalname,
      mimeType: uploaded.mimetype,
      size: uploaded.size,
      buffer: uploaded.buffer,
    });
    return { file };
  }

  @Get(':id/download')
  async download(
    @Param('id') fileId: string,
    @CurrentUser() user: SafeUserEntity,
    @Res({ passthrough: true }) res: Response
  ) {
    const { stream, file } = await this.filesService.getAuthorizedDownload(fileId, user);
    const safeFilename = file.originalName.replace(/["\r\n\\]/g, '_');
    const inlineSafe = file.mimeType.startsWith('image/') || file.mimeType === 'application/pdf';

    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'");
    res.setHeader(
      'Content-Disposition',
      `${inlineSafe ? 'inline' : 'attachment'}; filename="${safeFilename}"`
    );
    return new StreamableFile(stream);
  }
}
