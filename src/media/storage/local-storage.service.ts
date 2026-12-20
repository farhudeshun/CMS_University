import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import { promises as fs } from 'fs';
import { extname, join } from 'path';
import { StorageService, StoredObject } from './storage.service';

@Injectable()
export class LocalStorageService
  extends StorageService
  implements OnModuleInit
{
  private readonly logger = new Logger(LocalStorageService.name);

  constructor(private readonly configService: ConfigService) {
    super();
  }

  private get dir(): string {
    return this.configService.get<string>('storage.uploadDir', './uploads');
  }

  async onModuleInit(): Promise<void> {
    await fs.mkdir(this.dir, { recursive: true });
  }

  private keyFor(originalName: string): string {
    const safeExt = extname(originalName)
      .toLowerCase()
      .replace(/[^.a-z0-9]/g, '');
    return `${Date.now()}-${randomBytes(6).toString('hex')}${safeExt}`;
  }

  async upload(buffer: Buffer, originalName: string): Promise<StoredObject> {
    const key = this.keyFor(originalName);
    await fs.writeFile(join(this.dir, key), buffer);
    return { key, size: buffer.length };
  }

  async delete(key: string): Promise<void> {
    try {
      await fs.unlink(join(this.dir, key));
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
        this.logger.warn(`Failed to delete local file ${key}: ${String(err)}`);
      }
    }
  }

  getUrl(key: string): Promise<string> {
    return Promise.resolve(`/uploads/${key}`);
  }

  async ping(): Promise<boolean> {
    try {
      await fs.access(this.dir);
      return true;
    } catch {
      return false;
    }
  }
}
