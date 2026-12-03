import { Injectable, NotFoundException } from '@nestjs/common';
import { createReadStream } from 'node:fs';
import { access, mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Readable } from 'node:stream';
import { loadAppConfig } from '../config/env.config';
import type { SaveFileInput, StorageProvider } from './storage.provider';

/**
 * Local private disk storage provider for development MVP.
 * Files are written strictly inside STORAGE_ROOT outside the public static frontend directory.
 */
@Injectable()
export class LocalStorageProvider implements StorageProvider {
  private readonly rootDir: string;

  constructor() {
    const config = loadAppConfig();
    this.rootDir = path.resolve(config.storageRoot);
  }

  async saveBuffer(input: SaveFileInput): Promise<void> {
    const resolved = this.resolveSafePath(input.relativePath);
    await mkdir(path.dirname(resolved), { recursive: true });
    await writeFile(resolved, input.buffer, { flag: 'wx' });
  }

  async exists(relativePath: string): Promise<boolean> {
    const resolved = this.resolveSafePath(relativePath);
    try {
      await access(resolved);
      return true;
    } catch {
      return false;
    }
  }

  async readStream(relativePath: string): Promise<Readable> {
    const resolved = this.resolveSafePath(relativePath);
    if (!(await this.exists(relativePath))) {
      throw new NotFoundException({
        code: 'FILE_BLOB_MISSING',
        message: 'Stored file content could not be located.',
      });
    }
    return createReadStream(resolved);
  }

  async deleteObject(relativePath: string): Promise<void> {
    const resolved = this.resolveSafePath(relativePath);
    await unlink(resolved).catch(() => undefined);
  }

  private resolveSafePath(relativePath: string): string {
    const normalized = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
    if (!normalized || normalized.includes('..') || path.isAbsolute(normalized)) {
      throw new Error('Unsafe storage path rejected.');
    }
    const candidate = path.resolve(this.rootDir, normalized);
    const rootWithSep = this.rootDir.endsWith(path.sep) ? this.rootDir : `${this.rootDir}${path.sep}`;
    if (!candidate.startsWith(rootWithSep)) {
      throw new Error('Storage path traversal attempt rejected.');
    }
    return candidate;
  }
}
