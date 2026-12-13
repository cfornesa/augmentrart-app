import type { Readable } from 'node:stream';
import { Client } from '@replit/object-storage';
import type { FileStorage } from './fileStorage.js';
import { DiskFileStorage } from './diskStorage.js';

export class AppFileStorage implements FileStorage {
  private client: Client | undefined;

  private getClient(): Client {
    this.client ??= new Client();
    return this.client;
  }

  async put(objectName: string, bytes: Buffer): Promise<void> {
    const result = await this.getClient().uploadFromBytes(objectName, bytes);
    if (!result.ok) throw new Error(result.error.message);
  }

  async read(objectName: string): Promise<Readable> {
    return this.getClient().downloadAsStream(objectName);
  }

  async remove(objectName: string): Promise<void> {
    const result = await this.getClient().delete(objectName);
    if (!result.ok) throw new Error(result.error.message);
  }
}

export function createFileStorage(): FileStorage {
  return process.env.FILE_STORE_DIR ? new DiskFileStorage(process.env.FILE_STORE_DIR) : new AppFileStorage();
}
