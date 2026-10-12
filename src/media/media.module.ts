import { BadRequestException, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { randomBytes } from 'crypto';
import { extname } from 'path';
import { diskStorage } from 'multer';
import { MediaController } from './media.controller';
import { Media } from './media.entity';
import { MediaService } from './media.service';

const ALLOWED_MIMETYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/svg+xml',
  'application/pdf',
  'video/mp4',
];

@Module({
  imports: [
    TypeOrmModule.forFeature([Media]),
    MulterModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        storage: diskStorage({
          destination: config.get<string>('uploadDir', './uploads'),
          filename: (_req, file, cb) => {
            const safeName = `${Date.now()}-${randomBytes(6).toString('hex')}${extname(file.originalname).toLowerCase()}`;
            cb(null, safeName);
          },
        }),
        fileFilter: (_req, file, cb) => {
          if (!ALLOWED_MIMETYPES.includes(file.mimetype)) {
            cb(
              new BadRequestException(
                `File type "${file.mimetype}" is not allowed`,
              ),
              false,
            );
            return;
          }
          cb(null, true);
        },
        limits: { fileSize: 10 * 1024 * 1024 },
      }),
    }),
  ],
  controllers: [MediaController],
  providers: [MediaService],
})
export class MediaModule {}
