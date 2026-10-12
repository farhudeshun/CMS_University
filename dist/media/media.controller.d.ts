import { Role } from '../common/decorators/roles.decorator';
import { MediaService } from './media.service';
interface RequestWithUser {
    user: {
        id: number;
        email: string;
        role: Role;
    };
}
export declare class MediaController {
    private readonly mediaService;
    constructor(mediaService: MediaService);
    upload(req: RequestWithUser, file: Express.Multer.File): Promise<import("./media.entity").Media>;
    findAll(): Promise<import("./media.entity").Media[]>;
    remove(id: number): Promise<void>;
}
export {};
