import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash } from 'crypto';
import { Repository } from 'typeorm';
import { paginate, parsePageLimit } from '../common/pagination';
import { WebhooksService } from '../webhooks/webhooks.service';
import { ALLOWED_MIMETYPES, detectMime, readImageSize } from './file-signature';
import { MediaFolder } from './media-folder.entity';
import { Media } from './media.entity';
import { StorageService } from './storage/storage.service';

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export interface MediaResponse {
  id: number;
  originalName: string;
  mimetype: string;
  size: number;
  url: string;
  alt: string;
  caption: string;
  width?: number | null;
  height?: number | null;
  folderId?: number | null;
  uploadedBy?: { id: number; email: string };
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class MediaService {
  constructor(
    @InjectRepository(Media)
    private readonly mediaRepository: Repository<Media>,
    @InjectRepository(MediaFolder)
    private readonly folderRepository: Repository<MediaFolder>,
    private readonly storage: StorageService,
    private readonly webhooksService: WebhooksService,
  ) {}

  async save(
    file: Express.Multer.File,
    uploadedById?: number,
    extras: { alt?: string; caption?: string; folderId?: number } = {},
  ): Promise<MediaResponse> {
    if (!file) {
      throw new BadRequestException('No file provided');
    }
    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException('File exceeds the 10 MB limit');
    }

    const detected = detectMime(file.buffer);
    if (!detected || !ALLOWED_MIMETYPES.has(detected)) {
      throw new BadRequestException('File type is not allowed');
    }

    if (extras.folderId) {
      const folder = await this.folderRepository.findOne({
        where: { id: extras.folderId },
      });
      if (!folder) throw new BadRequestException('Folder not found');
    }

    const { key } = await this.storage.upload(
      file.buffer,
      file.originalname,
      detected,
    );
    const dimensions = readImageSize(file.buffer, detected);

    const media = this.mediaRepository.create({
      filename: key,
      originalName: file.originalname,
      mimetype: detected,
      size: file.size,
      url: key,
      alt: extras.alt ?? '',
      caption: extras.caption ?? '',
      folderId: extras.folderId,
      checksum: createHash('sha256').update(file.buffer).digest('hex'),
      width: dimensions.width,
      height: dimensions.height,
      uploadedById,
    });
    const saved = await this.mediaRepository.save(media);
    const response = await this.toResponse(saved);
    await this.webhooksService.dispatch('media.uploaded', { media: response });
    return response;
  }

  async findAll(query: {
    page?: number;
    limit?: number;
    folderId?: number;
    search?: string;
  }) {
    const { page, limit } = parsePageLimit(query.page, query.limit);
    const qb = this.mediaRepository
      .createQueryBuilder('media')
      .leftJoinAndSelect('media.uploadedBy', 'uploadedBy')
      .orderBy('media.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (query.folderId) {
      qb.andWhere('media.folderId = :folderId', { folderId: query.folderId });
    }
    if (query.search) {
      qb.andWhere(
        '(media.originalName ILIKE :q OR media.alt ILIKE :q OR media.caption ILIKE :q)',
        { q: `%${query.search}%` },
      );
    }

    const [items, total] = await qb.getManyAndCount();
    const mapped = await Promise.all(items.map((m) => this.toResponse(m)));
    return paginate(mapped, total, page, limit);
  }

  async findOne(id: number): Promise<MediaResponse> {
    const media = await this.mediaRepository.findOne({
      where: { id },
      relations: { uploadedBy: true },
    });
    if (!media) {
      throw new NotFoundException(`Media #${id} not found`);
    }
    return this.toResponse(media);
  }

  async update(
    id: number,
    data: { alt?: string; caption?: string; folderId?: number | null },
  ): Promise<MediaResponse> {
    const media = await this.mediaRepository.findOne({
      where: { id },
      relations: { uploadedBy: true },
    });
    if (!media) throw new NotFoundException(`Media #${id} not found`);
    if (data.alt !== undefined) media.alt = data.alt;
    if (data.caption !== undefined) media.caption = data.caption;
    if (data.folderId !== undefined) media.folderId = data.folderId;
    return this.toResponse(await this.mediaRepository.save(media));
  }

  async remove(id: number): Promise<void> {
    const media = await this.mediaRepository.findOne({ where: { id } });
    if (!media) {
      throw new NotFoundException(`Media #${id} not found`);
    }
    await this.storage.delete(media.filename);
    await this.mediaRepository.softRemove(media);
    await this.webhooksService.dispatch('media.deleted', { id });
  }

  listFolders(): Promise<MediaFolder[]> {
    return this.folderRepository.find({ order: { name: 'ASC' } });
  }

  async createFolder(input: {
    name: string;
    slug: string;
    parentId?: number;
  }): Promise<MediaFolder> {
    return this.folderRepository.save(this.folderRepository.create(input));
  }

  async removeFolder(id: number): Promise<void> {
    const folder = await this.folderRepository.findOne({ where: { id } });
    if (!folder) throw new NotFoundException(`Folder #${id} not found`);
    await this.folderRepository.remove(folder);
  }

  private async toResponse(media: Media): Promise<MediaResponse> {
    return {
      id: media.id,
      originalName: media.originalName,
      mimetype: media.mimetype,
      size: media.size,
      url: await this.storage.getUrl(media.filename),
      alt: media.alt,
      caption: media.caption,
      width: media.width,
      height: media.height,
      folderId: media.folderId,
      uploadedBy: media.uploadedBy
        ? { id: media.uploadedBy.id, email: media.uploadedBy.email }
        : undefined,
      createdAt: media.createdAt,
      updatedAt: media.updatedAt,
    };
  }
}
