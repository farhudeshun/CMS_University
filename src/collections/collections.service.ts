import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Collection, CollectionKind } from './collection.entity';
import { CreateCollectionDto, UpdateCollectionDto } from './dto/collection.dto';
import { assertValidFieldDefinitions } from './field-validator';

@Injectable()
export class CollectionsService {
  constructor(
    @InjectRepository(Collection)
    private readonly collectionRepository: Repository<Collection>,
  ) {}

  findAll(): Promise<Collection[]> {
    return this.collectionRepository.find({ order: { name: 'ASC' } });
  }

  async findBySlug(slug: string): Promise<Collection> {
    const collection = await this.collectionRepository.findOne({
      where: { slug },
    });
    if (!collection) {
      throw new NotFoundException(`Collection "${slug}" not found`);
    }
    return collection;
  }

  async create(dto: CreateCollectionDto): Promise<Collection> {
    const existing = await this.collectionRepository.findOne({
      where: { slug: dto.slug },
    });
    if (existing) {
      throw new ConflictException(`Collection "${dto.slug}" already exists`);
    }
    assertValidFieldDefinitions(dto.fields);
    return this.collectionRepository.save(
      this.collectionRepository.create({
        name: dto.name,
        slug: dto.slug,
        description: dto.description ?? '',
        kind: dto.kind ?? CollectionKind.COLLECTION,
        draftAndPublish: dto.draftAndPublish ?? true,
        localized: dto.localized ?? true,
        fields: dto.fields,
      }),
    );
  }

  async update(slug: string, dto: UpdateCollectionDto): Promise<Collection> {
    const collection = await this.findBySlug(slug);
    if (dto.slug && dto.slug !== slug) {
      const clash = await this.collectionRepository.findOne({
        where: { slug: dto.slug },
      });
      if (clash) {
        throw new ConflictException(`Collection "${dto.slug}" already exists`);
      }
      collection.slug = dto.slug;
    }
    if (dto.name !== undefined) collection.name = dto.name;
    if (dto.description !== undefined) collection.description = dto.description;
    if (dto.kind !== undefined) collection.kind = dto.kind;
    if (dto.draftAndPublish !== undefined) {
      collection.draftAndPublish = dto.draftAndPublish;
    }
    if (dto.localized !== undefined) collection.localized = dto.localized;
    if (dto.fields !== undefined) {
      assertValidFieldDefinitions(dto.fields);
      collection.fields = dto.fields;
    }
    return this.collectionRepository.save(collection);
  }

  async remove(slug: string): Promise<void> {
    const collection = await this.findBySlug(slug);
    await this.collectionRepository.remove(collection);
  }
}
