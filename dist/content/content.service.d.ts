import { Repository } from 'typeorm';
import { Category } from './category.entity';
import { Content } from './content.entity';
import { Tag } from './tag.entity';
import { CreateContentDto } from './dto/create-content.dto';
import { QueryContentDto } from './dto/query-content.dto';
import { UpdateContentDto } from './dto/update-content.dto';
export interface Paginated<T> {
    items: T[];
    meta: {
        total: number;
        page: number;
        limit: number;
        pages: number;
    };
}
export declare class ContentService {
    private readonly contentRepository;
    private readonly categoryRepository;
    private readonly tagRepository;
    constructor(contentRepository: Repository<Content>, categoryRepository: Repository<Category>, tagRepository: Repository<Tag>);
    findAll(query: QueryContentDto, options?: {
        publicOnly?: boolean;
    }): Promise<Paginated<Content>>;
    findBySlug(slug: string, options?: {
        publicOnly?: boolean;
    }): Promise<Content>;
    findById(id: number): Promise<Content>;
    create(dto: CreateContentDto, authorId?: number): Promise<Content>;
    update(slug: string, dto: UpdateContentDto): Promise<Content>;
    remove(slug: string): Promise<void>;
    private assertSlugFree;
    private resolveCategories;
    private resolveTags;
}
