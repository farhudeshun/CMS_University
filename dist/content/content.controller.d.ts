import { Role } from '../common/decorators/roles.decorator';
import { ContentService } from './content.service';
import { CreateContentDto } from './dto/create-content.dto';
import { QueryContentDto } from './dto/query-content.dto';
import { UpdateContentDto } from './dto/update-content.dto';
interface RequestWithUser {
    user?: {
        id: number;
        email: string;
        role: Role;
    };
}
export declare class ContentController {
    private readonly contentService;
    constructor(contentService: ContentService);
    findAll(query: QueryContentDto, req: RequestWithUser): Promise<import("./content.service").Paginated<import("./content.entity").Content>>;
    findOne(slug: string, req: RequestWithUser): Promise<import("./content.entity").Content>;
    create(dto: CreateContentDto, req: RequestWithUser): Promise<import("./content.entity").Content>;
    update(slug: string, dto: UpdateContentDto): Promise<import("./content.entity").Content>;
    remove(slug: string): Promise<void>;
}
export {};
