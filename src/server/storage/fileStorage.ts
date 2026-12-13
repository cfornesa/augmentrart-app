import { randomBytes } from 'node:crypto';
import type { Readable } from 'node:stream';

export interface FileStorage {
  put(objectName: string, bytes: Buffer): Promise<void>;
  read(objectName: string): Promise<Readable>;
  remove(objectName: string): Promise<void>;
}

export function makeFileId(): string {
  return randomBytes(16).toString('hex');
}

export function makeObjectName(artistId: number, fileId: string, extension: string): string {
  return `uploads/${artistId}/${fileId}.${extension}`;
}
