import { User } from '../users/user.entity';
import { MediaFolder } from './media-folder.entity';
export declare class Media {
    id: number;
    filename: string;
    originalName: string;
    mimetype: string;
    size: number;
    url: string;
    alt: string;
    caption: string;
    checksum?: string;
    width?: number | null;
    height?: number | null;
    folder?: MediaFolder | null;
    folderId?: number | null;
    uploadedBy?: User;
    uploadedById?: number;
    createdAt: Date;
    updatedAt: Date;
    deletedAt?: Date | null;
}
