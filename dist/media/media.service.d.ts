import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { Media } from './media.entity';
export declare class MediaService {
    private readonly mediaRepository;
    private readonly configService;
    constructor(mediaRepository: Repository<Media>, configService: ConfigService);
    get uploadDir(): string;
    save(file: Express.Multer.File, uploadedById?: number): Promise<Media>;
    findAll(): Promise<Media[]>;
    remove(id: number): Promise<void>;
}
