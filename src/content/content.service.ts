import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, In, Repository } from 'typeorm';
import { Category } from './category.entity';
import { Content, ContentStatus } from './content.entity';
import { Tag } from './tag.entity';
import { CreateContentDto } from './dto/create-content.dto';
import { QueryContentDto } from './dto/query-content.dto';
import { UpdateContentDto } from './dto/update-content.dto';

export interface Paginated<T> {
  items: T[];
  meta: { total: number; page: number; limit: number; pages: number };
}

@Injectable()
export class ContentService {
  constructor(
    @InjectRepository(Content)
    private readonly contentRepository: Repository<Content>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
  ) {}

  async findAll(
    query: QueryContentDto,
    options: { publicOnly?: boolean } = {},
  ): Promise<Paginated<Content>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const qb = this.contentRepository
      .createQueryBuilder('content')
      .leftJoinAndSelect('content.author', 'author')
      .leftJoinAndSelect('content.categories', 'category')
      .leftJoinAndSelect('content.tags', 'tag')
      .orderBy('content.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (options.publicOnly) {
      qb.andWhere('content.status = :status', {
        status: ContentStatus.PUBLISHED,
      });
    } else if (query.status) {
      qb.andWhere('content.status = :status', { status: query.status });
    }

    if (query.category) {
      qb.innerJoin(
        'content.categories',
        'filterCategory',
        'filterCategory.slug = :categorySlug',
        { categorySlug: query.category },
      );
    }

    if (query.tag) {
      qb.innerJoin('content.tags', 'filterTag', 'filterTag.slug = :tagSlug', {
        tagSlug: query.tag,
      });
    }

    if (query.search) {
      qb.andWhere('(content.title ILIKE :q OR content.body ILIKE :q)', {
        q: `%${query.search}%`,
      });
    }

    const [items, total] = await qb.getManyAndCount();
    return {
      items,
      meta: { total, page, limit, pages: Math.ceil(total / limit) },
    };
  }

  async findBySlug(
    slug: string,
    options: { publicOnly?: boolean } = {},
  ): Promise<Content> {
    const where: FindOptionsWhere<Content> = { slug };
    if (options.publicOnly) {
      where.status = ContentStatus.PUBLISHED;
    }
    const content = await this.contentRepository.findOne({
      where,
      relations: { author: true, categories: true, tags: true },
    });
    if (!content) {
      throw new NotFoundException(`Content with slug "${slug}" not found`);
    }
    return content;
  }

  async findById(id: number): Promise<Content> {
    const content = await this.contentRepository.findOne({
      where: { id },
      relations: { author: true, categories: true, tags: true },
    });
    if (!content) {
      throw new NotFoundException(`Content #${id} not found`);
    }
    return content;
  }

  async create(dto: CreateContentDto, authorId?: number): Promise<Content> {
    await this.assertSlugFree(dto.slug);

    const categories = await this.resolveCategories(dto.categorySlugs);
    const tags = await this.resolveTags(dto.tagSlugs);

    const content = this.contentRepository.create({
      title: dto.title,
      slug: dto.slug,
      body: dto.body ?? '',
      status: dto.status ?? ContentStatus.DRAFT,
      publishedAt:
        dto.status === ContentStatus.PUBLISHED ? new Date() : undefined,
      authorId,
      categories,
      tags,
    });
    return this.contentRepository.save(content);
  }

  async update(slug: string, dto: UpdateContentDto): Promise<Content> {
    const content = await this.findBySlug(slug);

    if (dto.slug && dto.slug !== content.slug) {
      await this.assertSlugFree(dto.slug);
      content.slug = dto.slug;
    }
    if (dto.title !== undefined) content.title = dto.title;
    if (dto.body !== undefined) content.body = dto.body;

    if (dto.status !== undefined && dto.status !== content.status) {
      content.status = dto.status;
      content.publishedAt =
        dto.status === ContentStatus.PUBLISHED
          ? (content.publishedAt ?? new Date())
          : undefined;
    }

    if (dto.categorySlugs !== undefined) {
      content.categories = await this.resolveCategories(dto.categorySlugs);
    }
    if (dto.tagSlugs !== undefined) {
      content.tags = await this.resolveTags(dto.tagSlugs);
    }

    return this.contentRepository.save(content);
  }

  async remove(slug: string): Promise<void> {
    const content = await this.findBySlug(slug);
    await this.contentRepository.remove(content);
  }

  private async assertSlugFree(slug: string): Promise<void> {
    const existing = await this.contentRepository.findOne({ where: { slug } });
    if (existing) {
      throw new ConflictException(`Slug "${slug}" is already in use`);
    }
  }

  private async resolveCategories(slugs?: string[]): Promise<Category[]> {
    if (!slugs || slugs.length === 0) return [];
    return this.categoryRepository.findBy({ slug: In(slugs) });
  }

  private async resolveTags(slugs?: string[]): Promise<Tag[]> {
    if (!slugs || slugs.length === 0) return [];
    return this.tagRepository.findBy({ slug: In(slugs) });
  }
}
