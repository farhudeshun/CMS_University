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
Object.defineProperty(exports, "__esModule", { value: true });
exports.ContentService = void 0;
const common_1 = require("@nestjs/common");
const entries_service_1 = require("../entries/entries.service");
const entry_entity_1 = require("../entries/entry.entity");
const content_entity_1 = require("./content.entity");
let ContentService = class ContentService {
    entriesService;
    constructor(entriesService) {
        this.entriesService = entriesService;
    }
    async findAll(query, options = {}) {
        if (options.publicOnly || !options.user) {
            const result = await this.entriesService.deliveryList('posts', {
                page: query.page,
                limit: query.limit,
                search: query.search,
                slug: undefined,
            });
            return {
                items: result.items.map((item) => this.toLegacy(item)),
                meta: result.meta,
            };
        }
        const result = await this.entriesService.findAll('posts', {
            page: query.page,
            limit: query.limit,
            search: query.search,
            status: query.status === content_entity_1.ContentStatus.PUBLISHED
                ? entry_entity_1.EntryStatus.PUBLISHED
                : query.status === content_entity_1.ContentStatus.DRAFT
                    ? entry_entity_1.EntryStatus.DRAFT
                    : undefined,
        }, options.user);
        return {
            items: result.items.map((item) => this.toLegacy(item)),
            meta: result.meta,
        };
    }
    async findBySlug(slug, options = {}) {
        if (options.publicOnly || !options.user) {
            const entry = await this.entriesService.deliveryOne('posts', slug, {});
            return this.toLegacy(entry);
        }
        const list = await this.entriesService.findAll('posts', { slug, limit: 1 }, options.user);
        const entry = list.items[0];
        if (!entry) {
            throw new common_1.NotFoundException(`Content with slug "${slug}" not found`);
        }
        return this.toLegacy(entry);
    }
    async create(dto, user) {
        const created = await this.entriesService.create('posts', {
            slug: dto.slug,
            data: {
                title: dto.title,
                slug: dto.slug,
                body: dto.body ?? '',
            },
        }, user);
        if (dto.status === content_entity_1.ContentStatus.PUBLISHED) {
            return this.toLegacy(await this.entriesService.publish('posts', created.id, user));
        }
        return this.toLegacy(created);
    }
    async update(slug, dto, user) {
        const current = await this.findBySlug(slug, { user });
        const updated = await this.entriesService.update('posts', current.id, {
            slug: dto.slug,
            data: {
                ...(dto.title !== undefined ? { title: dto.title } : {}),
                ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
                ...(dto.body !== undefined ? { body: dto.body } : {}),
            },
        }, user);
        if (dto.status === content_entity_1.ContentStatus.PUBLISHED) {
            return this.toLegacy(await this.entriesService.publish('posts', updated.id, user));
        }
        if (dto.status === content_entity_1.ContentStatus.DRAFT) {
            return this.toLegacy(await this.entriesService.unpublish('posts', updated.id, user));
        }
        return this.toLegacy(updated);
    }
    async remove(slug, user) {
        const current = await this.findBySlug(slug, { user });
        await this.entriesService.remove('posts', current.id, user);
    }
    toLegacy(entry) {
        return {
            id: entry.id,
            title: entry.data.title,
            slug: entry.slug ?? entry.data.slug,
            body: entry.data.body ?? '',
            status: entry.status,
            publishedAt: entry.publishedAt,
            author: entry.author,
            categories: entry.data.categories ?? [],
            tags: entry.data.tags ?? [],
            createdAt: entry.createdAt,
            updatedAt: entry.updatedAt,
        };
    }
};
exports.ContentService = ContentService;
exports.ContentService = ContentService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [entries_service_1.EntriesService])
], ContentService);
//# sourceMappingURL=content.service.js.map