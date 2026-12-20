import type { RequestWithUser } from '../common/types/auth-user';
import { MediaService } from './media.service';
declare class QueryMediaDto {
    page?: number;
    limit?: number;
    folderId?: number;
    search?: string;
}
declare class UpdateMediaDto {
    alt?: string;
    caption?: string;
    folderId?: number;
}
declare class CreateFolderDto {
    name: string;
    slug: string;
    parentId?: number;
}
export declare class MediaController {
    private readonly mediaService;
    constructor(mediaService: MediaService);
    upload(req: RequestWithUser, file: Express.Multer.File, body: {
        alt?: string;
        caption?: string;
        folderId?: string;
    }): Promise<import("./media.service").MediaResponse>;
    findAll(query: QueryMediaDto): Promise<import("../common/pagination").Paginated<import("./media.service").MediaResponse>>;
    listFolders(): Promise<import("./media-folder.entity").MediaFolder[]>;
    createFolder(dto: CreateFolderDto): Promise<import("./media-folder.entity").MediaFolder>;
    removeFolder(id: number): Promise<{
        success: boolean;
    }>;
    findOne(id: number): Promise<import("./media.service").MediaResponse>;
    update(id: number, dto: UpdateMediaDto): Promise<import("./media.service").MediaResponse>;
    remove(id: number): Promise<{
        success: boolean;
    }>;
}
export {};
