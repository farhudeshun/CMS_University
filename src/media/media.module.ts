import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { AuthModule } from '../auth/auth.module';
import { WebhooksModule } from '../webhooks/webhooks.module';
import { ALLOWED_MIMETYPES } from './file-signature';
import { MediaController } from './media.controller';
import { MediaFolder } from './media-folder.entity';
import { Media } from './media.entity';
import { MediaService } from './media.service';
import { StorageService } from './storage/storage.service';
import { LocalStorageService } from './storage/local-storage.service';
import { MinioStorageService } from './storage/minio-storage.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Media, MediaFolder]),
    AuthModule,
    WebhooksModule,
    MulterModule.register({
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (!ALLOWED_MIMETYPES.has(file.mimetype)) {
          cb(new Error(`File type "${file.mimetype}" is not allowed`), false);
          return;
        }
        cb(null, true);
      },
    }),
  ],
  controllers: [MediaController],
  providers: [
    MediaService,
    {
      provide: StorageService,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const driver = config.get<string>('storage.driver', 'local');
        return driver === 'minio'
          ? new MinioStorageService(config)
          : new LocalStorageService(config);
      },
    },
  ],
  exports: [StorageService, MediaService],
})
export class MediaModule {}
