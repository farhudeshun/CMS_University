import { Repository } from 'typeorm';
import { WebhooksService } from '../webhooks/webhooks.service';
import { MediaFolder } from './media-folder.entity';
import { Media } from './media.entity';
import { StorageService } from './storage/storage.service';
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
    uploadedBy?: {
        id: number;
        email: string;
    };
    createdAt: Date;
    updatedAt: Date;
}
export declare class MediaService {
    private readonly mediaRepository;
    private readonly folderRepository;
    private readonly storage;
    private readonly webhooksService;
    constructor(mediaRepository: Repository<Media>, folderRepository: Repository<MediaFolder>, storage: StorageService, webhooksService: WebhooksService);
    save(file: Express.Multer.File, uploadedById?: number, extras?: {
        alt?: string;
        caption?: string;
        folderId?: number;
    }): Promise<MediaResponse>;
    findAll(query: {
        page?: number;
        limit?: number;
        folderId?: number;
        search?: string;
    }): Promise<import("../common/pagination").Paginated<MediaResponse>>;
    findOne(id: number): Promise<MediaResponse>;
    update(id: number, data: {
        alt?: string;
        caption?: string;
        folderId?: number | null;
    }): Promise<MediaResponse>;
    remove(id: number): Promise<void>;
    listFolders(): Promise<MediaFolder[]>;
    createFolder(input: {
        name: string;
        slug: string;
        parentId?: number;
    }): Promise<MediaFolder>;
    removeFolder(id: number): Promise<void>;
    private toResponse;
}
