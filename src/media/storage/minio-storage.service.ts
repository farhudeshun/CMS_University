import {
  Injectable,
  Logger,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as Minio from 'minio';
import { randomBytes } from 'crypto';
import { extname } from 'path';
import { StorageService, StoredObject } from './storage.service';

@Injectable()
export class MinioStorageService
  extends StorageService
  implements OnModuleInit
{
  private readonly logger = new Logger(MinioStorageService.name);
  private readonly client: Minio.Client;
  private readonly bucket: string;
  private readonly accessKey: string;
  private readonly secretKey: string;
  private readonly publicUrl: string;
  private readonly presignExpirySecs: number;

  constructor(configService: ConfigService) {
    super();
    const endpoint = configService.get<string>(
      'storage.minio.endpoint',
      'localhost',
    );
    const port = configService.get<number>('storage.minio.port', 9000);
    this.accessKey = configService.get<string>(
      'storage.minio.accessKey',
      'minioadmin',
    );
    this.secretKey = configService.get<string>(
      'storage.minio.secretKey',
      'minioadmin',
    );
    this.bucket = configService.get<string>(
      'storage.minio.bucket',
      'cms-media',
    );
    this.publicUrl = configService.get<string>('storage.minio.publicUrl', '');
    this.presignExpirySecs = configService.get<number>(
      'storage.minio.presignExpirySecs',
      86400,
    );

    this.client = new Minio.Client({
      endPoint: endpoint,
      port,
      useSSL: configService.get<boolean>('storage.minio.useSsl', false),
      accessKey: this.accessKey,
      secretKey: this.secretKey,
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      const exists = await this.client.bucketExists(this.bucket);
      if (!exists) {
        await this.client.makeBucket(this.bucket, '');
        this.logger.log(`Created MinIO bucket "${this.bucket}"`);
      }
    } catch (err) {
      // Do not crash the app on boot — the health check surfaces the
      // problem and uploads will fail loudly with a clear error.
      this.logger.error(`MinIO init failed (${this.bucket}): ${String(err)}`);
    }
  }

  private keyFor(originalName: string): string {
    const safeExt = extname(originalName)
      .toLowerCase()
      .replace(/[^.a-z0-9]/g, '');
    return `${Date.now()}-${randomBytes(6).toString('hex')}${safeExt}`;
  }

  async upload(
    buffer: Buffer,
    originalName: string,
    mimetype: string,
  ): Promise<StoredObject> {
    const key = this.keyFor(originalName);
    try {
      await this.client.putObject(this.bucket, key, buffer, buffer.length, {
        'Content-Type': mimetype,
      });
    } catch (err) {
      throw new ServiceUnavailableException(
        `MinIO upload failed: ${String(err)}`,
      );
    }
    return { key, size: buffer.length };
  }

  async delete(key: string): Promise<void> {
    try {
      await this.client.removeObject(this.bucket, key);
    } catch (err) {
      this.logger.warn(`Failed to delete MinIO object ${key}: ${String(err)}`);
    }
  }

  async getUrl(key: string): Promise<string> {
    if (this.publicUrl) {
      return `${this.publicUrl.replace(/\/$/, '')}/${this.bucket}/${key}`;
    }
    return this.client.presignedGetObject(
      this.bucket,
      key,
      this.presignExpirySecs,
    );
  }

  async ping(): Promise<boolean> {
    try {
      await this.client.bucketExists(this.bucket);
      return true;
    } catch {
      return false;
    }
  }
}
