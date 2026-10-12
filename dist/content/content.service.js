"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ContentService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const category_entity_1 = require("./category.entity");
const content_entity_1 = require("./content.entity");
const tag_entity_1 = require("./tag.entity");
let ContentService = class ContentService {
    contentRepository;
    categoryRepository;
    tagRepository;
    constructor(contentRepository, categoryRepository, tagRepository) {
        this.contentRepository = contentRepository;
        this.categoryRepository = categoryRepository;
        this.tagRepository = tagRepository;
    }
    async findAll(query, options = {}) {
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
                status: content_entity_1.ContentStatus.PUBLISHED,
            });
        }
        else if (query.status) {
            qb.andWhere('content.status = :status', { status: query.status });
        }
        if (query.category) {
            qb.innerJoin('content.categories', 'filterCategory', 'filterCategory.slug = :categorySlug', { categorySlug: query.category });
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
    async findBySlug(slug, options = {}) {
        const where = { slug };
        if (options.publicOnly) {
            where.status = content_entity_1.ContentStatus.PUBLISHED;
        }
        const content = await this.contentRepository.findOne({
            where,
            relations: { author: true, categories: true, tags: true },
        });
        if (!content) {
            throw new common_1.NotFoundException(`Content with slug "${slug}" not found`);
        }
        return content;
    }
    async findById(id) {
        const content = await this.contentRepository.findOne({
            where: { id },
            relations: { author: true, categories: true, tags: true },
        });
        if (!content) {
            throw new common_1.NotFoundException(`Content #${id} not found`);
        }
        return content;
    }
    async create(dto, authorId) {
        await this.assertSlugFree(dto.slug);
        const categories = await this.resolveCategories(dto.categorySlugs);
        const tags = await this.resolveTags(dto.tagSlugs);
        const content = this.contentRepository.create({
            title: dto.title,
            slug: dto.slug,
            body: dto.body ?? '',
            status: dto.status ?? content_entity_1.ContentStatus.DRAFT,
            publishedAt: dto.status === content_entity_1.ContentStatus.PUBLISHED ? new Date() : undefined,
            authorId,
            categories,
            tags,
        });
        return this.contentRepository.save(content);
    }
    async update(slug, dto) {
        const content = await this.findBySlug(slug);
        if (dto.slug && dto.slug !== content.slug) {
            await this.assertSlugFree(dto.slug);
            content.slug = dto.slug;
        }
        if (dto.title !== undefined)
            content.title = dto.title;
        if (dto.body !== undefined)
            content.body = dto.body;
        if (dto.status !== undefined && dto.status !== content.status) {
            content.status = dto.status;
            content.publishedAt =
                dto.status === content_entity_1.ContentStatus.PUBLISHED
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
    async remove(slug) {
        const content = await this.findBySlug(slug);
        await this.contentRepository.remove(content);
    }
    async assertSlugFree(slug) {
        const existing = await this.contentRepository.findOne({ where: { slug } });
        if (existing) {
            throw new common_1.ConflictException(`Slug "${slug}" is already in use`);
        }
    }
    async resolveCategories(slugs) {
        if (!slugs || slugs.length === 0)
            return [];
        return this.categoryRepository.findBy({ slug: (0, typeorm_2.In)(slugs) });
    }
    async resolveTags(slugs) {
        if (!slugs || slugs.length === 0)
            return [];
        return this.tagRepository.findBy({ slug: (0, typeorm_2.In)(slugs) });
    }
};
exports.ContentService = ContentService;
exports.ContentService = ContentService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(content_entity_1.Content)),
    __param(1, (0, typeorm_1.InjectRepository)(category_entity_1.Category)),
    __param(2, (0, typeorm_1.InjectRepository)(tag_entity_1.Tag)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], ContentService);
//# sourceMappingURL=content.service.js.map