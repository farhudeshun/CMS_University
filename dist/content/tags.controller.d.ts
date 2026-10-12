import { Repository } from 'typeorm';
import { CreateTaxonomyDto } from './dto/create-taxonomy.dto';
import { Tag } from './tag.entity';
export declare class TagsController {
    private readonly tagRepository;
    constructor(tagRepository: Repository<Tag>);
    findAll(): Promise<Tag[]>;
    create(dto: CreateTaxonomyDto): Promise<Tag>;
    update(slug: string, dto: CreateTaxonomyDto): Promise<Tag>;
    remove(slug: string): Promise<{
        success: boolean;
    }>;
}
