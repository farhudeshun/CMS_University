import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service';
import { Collection, CollectionKind } from '../collections/collection.entity';
import { CollectionsService } from '../collections/collections.service';
import {
  applyFieldDefaults,
  extractSearchText,
  extractSlug,
  validateEntryData,
} from '../collections/field-validator';
import { FieldDefinition } from '../collections/field.types';
import { randomToken, sha256 } from '../common/crypto';
import { paginate, parsePageLimit } from '../common/pagination';
import { AuthUser } from '../common/types/auth-user';
import { LocalesService } from '../locales/locales.service';
import { Media } from '../media/media.entity';
import { AccessScope } from '../permissions/permission.entity';
import { PermissionsService } from '../permissions/permissions.service';
import { WebhooksService } from '../webhooks/webhooks.service';
import {
  CreateEntryDto,
  QueryEntriesDto,
  UpdateEntryDto,
} from './dto/entry.dto';
import { EntryRevision } from './entry-revision.entity';
import { Entry, EntryStatus } from './entry.entity';
import { PreviewToken } from './preview-token.entity';

@Injectable()
export class EntriesService {
  constructor(
    @InjectRepository(Entry)
    private readonly entryRepository: Repository<Entry>,
    @InjectRepository(EntryRevision)
    private readonly revisionRepository: Repository<EntryRevision>,
    @InjectRepository(PreviewToken)
    private readonly previewRepository: Repository<PreviewToken>,
    @InjectRepository(Media)
    private readonly mediaRepository: Repository<Media>,
    private readonly collectionsService: CollectionsService,
    private readonly localesService: LocalesService,
    private readonly permissionsService: PermissionsService,
    private readonly auditService: AuditService,
    private readonly webhooksService: WebhooksService,
  ) {}

  async findAll(
    collectionSlug: string,
    query: QueryEntriesDto,
    user: AuthUser,
  ) {
    const collection = await this.collectionsService.findBySlug(collectionSlug);
    await this.permissionsService.assert(user, 'read', collection.slug);
    const { page, limit } = parsePageLimit(query.page, query.limit);
    const qb = this.baseQuery(collection.id)
      .skip((page - 1) * limit)
      .take(limit);

    this.applySort(qb, query.sort);
    if (query.locale)
      qb.andWhere('entry.locale = :locale', { locale: query.locale });
    if (query.status)
      qb.andWhere('entry.status = :status', { status: query.status });
    if (query.slug) qb.andWhere('entry.slug = :slug', { slug: query.slug });
    if (query.authorId) {
      qb.andWhere('entry.authorId = :authorId', { authorId: query.authorId });
    }
    if (query.search) {
      qb.andWhere(`entry."searchVector" @@ plainto_tsquery('simple', :q)`, {
        q: query.search,
      });
    }

    const scope = await this.permissionsService.scopeFor(
      user,
      'read',
      collection.slug,
    );
    if (scope === AccessScope.OWN) {
      qb.andWhere('(entry.authorId = :userId OR entry.status = :published)', {
        userId: user.id,
        published: EntryStatus.PUBLISHED,
      });
    }

    const [items, total] = await qb.getManyAndCount();
    const populated = await this.populateMany(
      items,
      collection.fields,
      query.populate,
    );
    return paginate(populated, total, page, limit);
  }

  async findOne(
    collectionSlug: string,
    id: number,
    user: AuthUser,
    populate?: string,
  ) {
    const collection = await this.collectionsService.findBySlug(collectionSlug);
    const entry = await this.getEntryOrFail(collection.id, id);
    await this.permissionsService.assert(
      user,
      'read',
      collection.slug,
      entry.authorId,
    );
    return this.serialize(entry, collection.fields, populate);
  }

  async create(collectionSlug: string, dto: CreateEntryDto, user: AuthUser) {
    const collection = await this.collectionsService.findBySlug(collectionSlug);
    await this.permissionsService.assert(user, 'create', collection.slug);
    const locale = await this.resolveLocale(collection, dto.locale);

    if (collection.kind === CollectionKind.SINGLE) {
      const existing = await this.entryRepository.findOne({
        where: { collectionId: collection.id, locale },
      });
      if (existing) {
        throw new ConflictException(
          `Singleton "${collection.slug}" already has an entry for ${locale}`,
        );
      }
    }

    let data = applyFieldDefaults(collection.fields, dto.data ?? {});
    data = validateEntryData(collection.fields, data);
    await this.assertRelations(collection.fields, data);
    await this.assertUniqueFields(collection, locale, data);

    const slug = dto.slug ?? extractSlug(collection.fields, data);
    if (slug) await this.assertSlugFree(collection.id, locale, slug);

    const entry = await this.entryRepository.save(
      this.entryRepository.create({
        collectionId: collection.id,
        locale,
        slug,
        status: EntryStatus.DRAFT,
        data,
        authorId: user.id || undefined,
      }),
    );
    await this.refreshSearch(entry);
    await this.snapshot(entry, user.id, 'created');
    await this.auditService.record({
      actorId: user.id,
      actorEmail: user.email,
      action: 'entry.create',
      resourceType: collection.slug,
      resourceId: entry.id,
    });
    await this.webhooksService.dispatch('entry.created', {
      collection: collection.slug,
      entry: this.toPublic(entry),
    });
    return this.serialize(entry, collection.fields);
  }

  async update(
    collectionSlug: string,
    id: number,
    dto: UpdateEntryDto,
    user: AuthUser,
  ) {
    const collection = await this.collectionsService.findBySlug(collectionSlug);
    const entry = await this.getEntryOrFail(collection.id, id);
    await this.permissionsService.assert(
      user,
      'update',
      collection.slug,
      entry.authorId,
    );

    if (dto.locale && dto.locale !== entry.locale) {
      await this.localesService.assertExists(dto.locale);
      entry.locale = dto.locale;
    }

    if (dto.data) {
      const merged = { ...entry.data, ...dto.data };
      const data = validateEntryData(collection.fields, merged, {
        partial: false,
      });
      await this.assertRelations(collection.fields, data);
      await this.assertUniqueFields(collection, entry.locale, data, entry.id);
      entry.data = data;
    }

    const slug =
      dto.slug ?? extractSlug(collection.fields, entry.data) ?? entry.slug;
    if (slug && slug !== entry.slug) {
      await this.assertSlugFree(collection.id, entry.locale, slug, entry.id);
    }
    entry.slug = slug;

    const saved = await this.entryRepository.save(entry);
    await this.refreshSearch(saved);
    await this.snapshot(saved, user.id, 'updated');
    await this.auditService.record({
      actorId: user.id,
      actorEmail: user.email,
      action: 'entry.update',
      resourceType: collection.slug,
      resourceId: saved.id,
    });
    await this.webhooksService.dispatch('entry.updated', {
      collection: collection.slug,
      entry: this.toPublic(saved),
    });
    return this.serialize(saved, collection.fields);
  }

  async remove(collectionSlug: string, id: number, user: AuthUser) {
    const collection = await this.collectionsService.findBySlug(collectionSlug);
    const entry = await this.getEntryOrFail(collection.id, id);
    await this.permissionsService.assert(
      user,
      'delete',
      collection.slug,
      entry.authorId,
    );
    await this.entryRepository.softRemove(entry);
    await this.auditService.record({
      actorId: user.id,
      actorEmail: user.email,
      action: 'entry.delete',
      resourceType: collection.slug,
      resourceId: id,
    });
    await this.webhooksService.dispatch('entry.deleted', {
      collection: collection.slug,
      id,
    });
  }

  async publish(collectionSlug: string, id: number, user: AuthUser) {
    const collection = await this.collectionsService.findBySlug(collectionSlug);
    const entry = await this.getEntryOrFail(collection.id, id);
    await this.permissionsService.assert(
      user,
      'publish',
      collection.slug,
      entry.authorId,
    );
    validateEntryData(collection.fields, entry.data);
    entry.status = EntryStatus.PUBLISHED;
    entry.publishedData = { ...entry.data };
    entry.publishedAt = new Date();
    entry.scheduledAt = null;
    const saved = await this.entryRepository.save(entry);
    await this.snapshot(saved, user.id, 'published');
    await this.auditService.record({
      actorId: user.id,
      actorEmail: user.email,
      action: 'entry.publish',
      resourceType: collection.slug,
      resourceId: saved.id,
    });
    await this.webhooksService.dispatch('entry.published', {
      collection: collection.slug,
      entry: this.toPublic(saved, true),
    });
    return this.serialize(saved, collection.fields);
  }

  async unpublish(collectionSlug: string, id: number, user: AuthUser) {
    const collection = await this.collectionsService.findBySlug(collectionSlug);
    const entry = await this.getEntryOrFail(collection.id, id);
    await this.permissionsService.assert(
      user,
      'publish',
      collection.slug,
      entry.authorId,
    );
    entry.status = EntryStatus.DRAFT;
    entry.scheduledAt = null;
    const saved = await this.entryRepository.save(entry);
    await this.snapshot(saved, user.id, 'unpublished');
    await this.webhooksService.dispatch('entry.unpublished', {
      collection: collection.slug,
      id: saved.id,
    });
    return this.serialize(saved, collection.fields);
  }

  async schedule(
    collectionSlug: string,
    id: number,
    scheduledAt: string,
    user: AuthUser,
  ) {
    const when = new Date(scheduledAt);
    if (Number.isNaN(when.getTime()) || when.getTime() <= Date.now()) {
      throw new BadRequestException('scheduledAt must be a future datetime');
    }
    const collection = await this.collectionsService.findBySlug(collectionSlug);
    const entry = await this.getEntryOrFail(collection.id, id);
    await this.permissionsService.assert(
      user,
      'publish',
      collection.slug,
      entry.authorId,
    );
    entry.scheduledAt = when;
    const saved = await this.entryRepository.save(entry);
    await this.snapshot(saved, user.id, `scheduled for ${when.toISOString()}`);
    return this.serialize(saved, collection.fields);
  }

  async publishDue(): Promise<number> {
    const due = await this.entryRepository
      .createQueryBuilder('entry')
      .where('entry.scheduledAt IS NOT NULL')
      .andWhere('entry.scheduledAt <= :now', { now: new Date() })
      .andWhere('entry.status != :published', {
        published: EntryStatus.PUBLISHED,
      })
      .getMany();

    for (const entry of due) {
      entry.status = EntryStatus.PUBLISHED;
      entry.publishedData = { ...entry.data };
      entry.publishedAt = new Date();
      entry.scheduledAt = null;
      const saved = await this.entryRepository.save(entry);
      await this.snapshot(saved, saved.authorId, 'scheduled publish');
      const collection = await this.collectionsService
        .findBySlug((await this.collectionSlugById(saved.collectionId)) ?? '')
        .catch(() => null);
      if (collection) {
        await this.webhooksService.dispatch('entry.published', {
          collection: collection.slug,
          entry: this.toPublic(saved, true),
        });
      }
    }
    return due.length;
  }

  async revisions(collectionSlug: string, id: number, user: AuthUser) {
    const collection = await this.collectionsService.findBySlug(collectionSlug);
    const entry = await this.getEntryOrFail(collection.id, id);
    await this.permissionsService.assert(
      user,
      'read',
      collection.slug,
      entry.authorId,
    );
    return this.revisionRepository.find({
      where: { entryId: id },
      order: { version: 'DESC' },
    });
  }

  async restore(
    collectionSlug: string,
    id: number,
    version: number,
    user: AuthUser,
  ) {
    const collection = await this.collectionsService.findBySlug(collectionSlug);
    const entry = await this.getEntryOrFail(collection.id, id);
    await this.permissionsService.assert(
      user,
      'update',
      collection.slug,
      entry.authorId,
    );
    const revision = await this.revisionRepository.findOne({
      where: { entryId: id, version },
    });
    if (!revision) {
      throw new NotFoundException(`Revision ${version} not found`);
    }
    entry.data = { ...revision.data };
    entry.slug = revision.slug;
    const saved = await this.entryRepository.save(entry);
    await this.refreshSearch(saved);
    await this.snapshot(saved, user.id, `restored revision ${version}`);
    return this.serialize(saved, collection.fields);
  }

  async createPreviewToken(collectionSlug: string, id: number, user: AuthUser) {
    const collection = await this.collectionsService.findBySlug(collectionSlug);
    const entry = await this.getEntryOrFail(collection.id, id);
    await this.permissionsService.assert(
      user,
      'read',
      collection.slug,
      entry.authorId,
    );
    const raw = randomToken(24);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await this.previewRepository.save(
      this.previewRepository.create({
        tokenHash: sha256(raw),
        entryId: entry.id,
        expiresAt,
        createdById: user.id,
      }),
    );
    return { token: raw, expiresAt };
  }

  async deliveryList(collectionSlug: string, query: QueryEntriesDto) {
    const collection = await this.collectionsService.findBySlug(collectionSlug);
    const { page, limit } = parsePageLimit(query.page, query.limit);
    const locale =
      query.locale ?? (await this.localesService.getDefault()).code;
    const qb = this.baseQuery(collection.id)
      .andWhere('entry.status = :status', { status: EntryStatus.PUBLISHED })
      .andWhere('entry.locale = :locale', { locale })
      .skip((page - 1) * limit)
      .take(limit);
    this.applySort(qb, query.sort ?? 'publishedAt:desc');
    if (query.slug) qb.andWhere('entry.slug = :slug', { slug: query.slug });
    if (query.search) {
      qb.andWhere(`entry."searchVector" @@ plainto_tsquery('simple', :q)`, {
        q: query.search,
      });
    }
    const [items, total] = await qb.getManyAndCount();
    const published = items.map((item) => this.asPublished(item));
    const populated = await this.populateMany(
      published,
      collection.fields,
      query.populate,
      true,
    );
    return paginate(populated, total, page, limit);
  }

  async deliveryOne(
    collectionSlug: string,
    slugOrId: string,
    query: { locale?: string; populate?: string; preview?: string },
  ) {
    const collection = await this.collectionsService.findBySlug(collectionSlug);
    const locale =
      query.locale ?? (await this.localesService.getDefault()).code;

    let entry: Entry | null = null;
    if (/^\d+$/.test(slugOrId)) {
      entry = await this.entryRepository.findOne({
        where: { collectionId: collection.id, id: Number(slugOrId) },
        relations: { author: true },
      });
    } else {
      entry = await this.entryRepository.findOne({
        where: { collectionId: collection.id, locale, slug: slugOrId },
        relations: { author: true },
      });
    }
    if (!entry) {
      throw new NotFoundException('Entry not found');
    }

    if (query.preview) {
      const preview = await this.previewRepository.findOne({
        where: { tokenHash: sha256(query.preview), entryId: entry.id },
      });
      if (!preview || preview.expiresAt.getTime() < Date.now()) {
        throw new NotFoundException('Entry not found');
      }
      return this.serialize(entry, collection.fields, query.populate);
    }

    if (entry.status !== EntryStatus.PUBLISHED || !entry.publishedData) {
      throw new NotFoundException('Entry not found');
    }
    return this.serialize(
      this.asPublished(entry),
      collection.fields,
      query.populate,
      true,
    );
  }

  private baseQuery(collectionId: number) {
    return this.entryRepository
      .createQueryBuilder('entry')
      .leftJoinAndSelect('entry.author', 'author')
      .where('entry.collectionId = :collectionId', { collectionId });
  }

  private applySort(
    qb: ReturnType<Repository<Entry>['createQueryBuilder']>,
    sort?: string,
  ) {
    const [field, direction] = (sort ?? 'updatedAt:desc').split(':');
    const allowed = new Set([
      'createdAt',
      'updatedAt',
      'publishedAt',
      'slug',
      'id',
    ]);
    const column = allowed.has(field) ? field : 'updatedAt';
    qb.orderBy(
      `entry.${column}`,
      direction?.toLowerCase() === 'asc' ? 'ASC' : 'DESC',
    );
  }

  private async getEntryOrFail(collectionId: number, id: number) {
    const entry = await this.entryRepository.findOne({
      where: { id, collectionId },
      relations: { author: true },
    });
    if (!entry) throw new NotFoundException(`Entry #${id} not found`);
    return entry;
  }

  private async resolveLocale(collection: Collection, locale?: string) {
    if (!collection.localized) {
      return (await this.localesService.getDefault()).code;
    }
    const code = locale ?? (await this.localesService.getDefault()).code;
    await this.localesService.assertExists(code);
    return code;
  }

  private async assertSlugFree(
    collectionId: number,
    locale: string,
    slug: string,
    ignoreId?: number,
  ) {
    const existing = await this.entryRepository.findOne({
      where: { collectionId, locale, slug },
    });
    if (existing && existing.id !== ignoreId) {
      throw new ConflictException(`Slug "${slug}" is already in use`);
    }
  }

  private async assertUniqueFields(
    collection: Collection,
    locale: string,
    data: Record<string, unknown>,
    ignoreId?: number,
  ) {
    for (const field of collection.fields.filter((f) => f.unique)) {
      const value = data[field.name];
      if (value === undefined || value === null) continue;
      const qb = this.entryRepository
        .createQueryBuilder('entry')
        .where('entry.collectionId = :collectionId', {
          collectionId: collection.id,
        })
        .andWhere('entry.locale = :locale', { locale })
        .andWhere(`entry.data ->> :field = :value`, {
          field: field.name,
          value:
            typeof value === 'string' ||
            typeof value === 'number' ||
            typeof value === 'boolean'
              ? String(value)
              : JSON.stringify(value),
        });
      if (ignoreId) qb.andWhere('entry.id != :ignoreId', { ignoreId });
      const clash = await qb.getOne();
      if (clash) {
        throw new ConflictException(`Field "${field.name}" must be unique`);
      }
    }
  }

  private async assertRelations(
    fields: FieldDefinition[],
    data: Record<string, unknown>,
  ) {
    for (const field of fields) {
      if (field.type === 'media' && data[field.name] !== undefined) {
        await this.assertMediaIds([Number(data[field.name])]);
      }
      if (field.type === 'mediaMany' && Array.isArray(data[field.name])) {
        await this.assertMediaIds(data[field.name] as number[]);
      }
      if (
        (field.type === 'relation' || field.type === 'relationMany') &&
        field.relationCollection &&
        data[field.name] !== undefined
      ) {
        const ids =
          field.type === 'relation'
            ? [Number(data[field.name])]
            : (data[field.name] as number[]);
        await this.assertRelatedEntries(field.relationCollection, ids);
      }
    }
  }

  private async assertMediaIds(ids: number[]) {
    if (ids.length === 0) return;
    const found = await this.mediaRepository.findBy({ id: In(ids) });
    if (found.length !== ids.length) {
      throw new BadRequestException('One or more media ids do not exist');
    }
  }

  private async assertRelatedEntries(collectionSlug: string, ids: number[]) {
    if (ids.length === 0) return;
    const collection = await this.collectionsService.findBySlug(collectionSlug);
    const found = await this.entryRepository.find({
      where: { collectionId: collection.id, id: In(ids) },
    });
    if (found.length !== ids.length) {
      throw new BadRequestException(
        `One or more ${collectionSlug} relations do not exist`,
      );
    }
  }

  private async snapshot(
    entry: Entry,
    userId: number | undefined,
    note: string,
  ) {
    const last = await this.revisionRepository.findOne({
      where: { entryId: entry.id },
      order: { version: 'DESC' },
    });
    await this.revisionRepository.save(
      this.revisionRepository.create({
        entryId: entry.id,
        version: (last?.version ?? 0) + 1,
        data: entry.data,
        publishedData: entry.publishedData,
        status: entry.status,
        slug: entry.slug,
        createdById: userId || undefined,
        note,
      }),
    );
  }

  private async refreshSearch(entry: Entry) {
    const text = `${entry.slug ?? ''} ${extractSearchText(entry.data)}`;
    await this.entryRepository.query(
      `UPDATE entries SET "searchVector" = to_tsvector('simple', $1) WHERE id = $2`,
      [text, entry.id],
    );
  }

  private asPublished(entry: Entry): Entry {
    return {
      ...entry,
      data: entry.publishedData ?? entry.data,
    };
  }

  private toPublic(entry: Entry, published = false) {
    return {
      id: entry.id,
      locale: entry.locale,
      slug: entry.slug,
      status: entry.status,
      data: published ? (entry.publishedData ?? entry.data) : entry.data,
      publishedAt: entry.publishedAt,
      updatedAt: entry.updatedAt,
    };
  }

  private async serialize(
    entry: Entry,
    fields: FieldDefinition[],
    populate?: string,
    publishedOnly = false,
  ) {
    const [result] = await this.populateMany(
      [entry],
      fields,
      populate,
      publishedOnly,
    );
    return result;
  }

  private async populateMany(
    entries: Entry[],
    fields: FieldDefinition[],
    populate?: string,
    publishedOnly = false,
  ) {
    const wanted = new Set(
      (populate ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    );

    return Promise.all(
      entries.map(async (entry) => {
        const data = { ...entry.data };
        if (wanted.size > 0) {
          for (const field of fields) {
            if (!wanted.has(field.name) || data[field.name] === undefined) {
              continue;
            }
            if (field.type === 'media') {
              data[field.name] = await this.mediaRepository.findOne({
                where: { id: Number(data[field.name]) },
              });
            }
            if (field.type === 'mediaMany' && Array.isArray(data[field.name])) {
              data[field.name] = await this.mediaRepository.findBy({
                id: In(data[field.name] as number[]),
              });
            }
            if (
              (field.type === 'relation' || field.type === 'relationMany') &&
              field.relationCollection
            ) {
              const ids =
                field.type === 'relation'
                  ? [Number(data[field.name])]
                  : (data[field.name] as number[]);
              const related = await this.entryRepository.find({
                where: { id: In(ids) },
              });
              data[field.name] = related
                .filter((item) =>
                  publishedOnly ? item.status === EntryStatus.PUBLISHED : true,
                )
                .map((item) => (publishedOnly ? this.asPublished(item) : item))
                .map((item) => this.toPublic(item, publishedOnly));
            }
          }
        }

        return {
          id: entry.id,
          collectionId: entry.collectionId,
          locale: entry.locale,
          slug: entry.slug,
          status: entry.status,
          data,
          publishedData: publishedOnly ? undefined : entry.publishedData,
          hasDraftChanges:
            entry.status === EntryStatus.PUBLISHED &&
            JSON.stringify(entry.data) !==
              JSON.stringify(entry.publishedData ?? {}),
          author: entry.author
            ? {
                id: entry.author.id,
                email: entry.author.email,
                name: entry.author.name,
              }
            : undefined,
          publishedAt: entry.publishedAt,
          scheduledAt: entry.scheduledAt,
          createdAt: entry.createdAt,
          updatedAt: entry.updatedAt,
        };
      }),
    );
  }

  private async collectionSlugById(id: number): Promise<string | null> {
    const collections = await this.collectionsService.findAll();
    return collections.find((c) => c.id === id)?.slug ?? null;
  }
}
