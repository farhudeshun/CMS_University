import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthUser } from '../common/types/auth-user';
import { EntriesService } from '../entries/entries.service';
import { EntryStatus } from '../entries/entry.entity';
import { ContentStatus } from './content.entity';
import { CreateContentDto } from './dto/create-content.dto';
import { QueryContentDto } from './dto/query-content.dto';
import { UpdateContentDto } from './dto/update-content.dto';

export interface Paginated<T> {
  items: T[];
  meta: { total: number; page: number; limit: number; pages: number };
}

/**
 * Compatibility facade over the posts collection so existing /content
 * clients keep working after the move to typed collections.
 */
@Injectable()
export class ContentService {
  constructor(private readonly entriesService: EntriesService) {}

  async findAll(
    query: QueryContentDto,
    options: { publicOnly?: boolean; user?: AuthUser } = {},
  ) {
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

    const result = await this.entriesService.findAll(
      'posts',
      {
        page: query.page,
        limit: query.limit,
        search: query.search,
        status:
          query.status === ContentStatus.PUBLISHED
            ? EntryStatus.PUBLISHED
            : query.status === ContentStatus.DRAFT
              ? EntryStatus.DRAFT
              : undefined,
      },
      options.user,
    );
    return {
      items: result.items.map((item) => this.toLegacy(item)),
      meta: result.meta,
    };
  }

  async findBySlug(
    slug: string,
    options: { publicOnly?: boolean; user?: AuthUser } = {},
  ) {
    if (options.publicOnly || !options.user) {
      const entry = await this.entriesService.deliveryOne('posts', slug, {});
      return this.toLegacy(entry);
    }
    const list = await this.entriesService.findAll(
      'posts',
      { slug, limit: 1 },
      options.user,
    );
    const entry = list.items[0];
    if (!entry) {
      throw new NotFoundException(`Content with slug "${slug}" not found`);
    }
    return this.toLegacy(entry);
  }

  async create(dto: CreateContentDto, user: AuthUser) {
    const created = await this.entriesService.create(
      'posts',
      {
        slug: dto.slug,
        data: {
          title: dto.title,
          slug: dto.slug,
          body: dto.body ?? '',
        },
      },
      user,
    );
    if (dto.status === ContentStatus.PUBLISHED) {
      return this.toLegacy(
        await this.entriesService.publish('posts', created.id, user),
      );
    }
    return this.toLegacy(created);
  }

  async update(slug: string, dto: UpdateContentDto, user: AuthUser) {
    const current = await this.findBySlug(slug, { user });
    const updated = await this.entriesService.update(
      'posts',
      current.id,
      {
        slug: dto.slug,
        data: {
          ...(dto.title !== undefined ? { title: dto.title } : {}),
          ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
          ...(dto.body !== undefined ? { body: dto.body } : {}),
        },
      },
      user,
    );
    if (dto.status === ContentStatus.PUBLISHED) {
      return this.toLegacy(
        await this.entriesService.publish('posts', updated.id, user),
      );
    }
    if (dto.status === ContentStatus.DRAFT) {
      return this.toLegacy(
        await this.entriesService.unpublish('posts', updated.id, user),
      );
    }
    return this.toLegacy(updated);
  }

  async remove(slug: string, user: AuthUser) {
    const current = await this.findBySlug(slug, { user });
    await this.entriesService.remove('posts', current.id, user);
  }

  private toLegacy(entry: {
    id: number;
    slug?: string;
    status: string;
    data: Record<string, unknown>;
    publishedAt?: Date | null;
    createdAt: Date;
    updatedAt: Date;
    author?: { id: number; email: string; name?: string };
  }) {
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
}
