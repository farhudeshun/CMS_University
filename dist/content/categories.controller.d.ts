import { Repository } from 'typeorm';
import { Category } from './category.entity';
import { CreateTaxonomyDto } from './dto/create-taxonomy.dto';
export declare class CategoriesController {
    private readonly categoryRepository;
    constructor(categoryRepository: Repository<Category>);
    findAll(): Promise<Category[]>;
    create(dto: CreateTaxonomyDto): Promise<Category>;
    update(slug: string, dto: CreateTaxonomyDto): Promise<Category>;
    remove(slug: string): Promise<{
        success: boolean;
    }>;
}
