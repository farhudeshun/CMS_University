import { User } from '../users/user.entity';
export declare class Media {
    id: number;
    filename: string;
    originalName: string;
    mimetype: string;
    size: number;
    url: string;
    uploadedBy?: User;
    uploadedById?: number;
    createdAt: Date;
}
