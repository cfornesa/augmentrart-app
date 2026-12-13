import { access, mkdir, rm, writeFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { isAbsolute, resolve, sep } from 'node:path';
import type { Readable } from 'node:stream';
import type { FileStorage } from './fileStorage.js';

export class DiskFileStorage implements FileStorage {
  private readonly root: string;

  constructor(directory = process.env.FILE_STORE_DIR) {
    if (!directory) throw new Error('FILE_STORE_DIR is required for disk storage');
    this.root = resolve(directory);
  }

  async put(objectName: string, bytes: Buffer): Promise<void> {
    const path = this.pathFor(objectName);
    await mkdir(resolve(path, '..'), { recursive: true });
    await writeFile(path, bytes);
  }

  async read(objectName: string): Promise<Readable> {
    const path = this.pathFor(objectName);
    await access(path);
    return createReadStream(path);
  }

  async remove(objectName: string): Promise<void> {
    await rm(this.pathFor(objectName));
  }

  private pathFor(objectName: string): string {
    if (isAbsolute(objectName)) throw new Error('Invalid object name');
    const path = resolve(this.root, objectName);
    if (!path.startsWith(`${this.root}${sep}`)) throw new Error('Invalid object name');
    return path;
  }
}
