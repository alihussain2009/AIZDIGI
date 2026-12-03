import type { Readable } from 'node:stream';

export interface SaveFileInput {
  relativePath: string;
  buffer: Buffer;
}

export interface StorageProvider {
  saveBuffer(input: SaveFileInput): Promise<void>;
  readStream(relativePath: string): Promise<Readable>;
  exists(relativePath: string): Promise<boolean>;
  deleteObject(relativePath: string): Promise<void>;
}

export const STORAGE_PROVIDER = Symbol('STORAGE_PROVIDER');
