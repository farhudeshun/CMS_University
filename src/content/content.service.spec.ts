import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Category } from './category.entity';
import { Content, ContentStatus } from './content.entity';
import { ContentService } from './content.service';
import { Tag } from './tag.entity';

describe('ContentService', () => {
  let service: ContentService;

  const qb = {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    innerJoin: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn(),
  };

  const contentRepository = {
    createQueryBuilder: jest.fn().mockReturnValue(qb),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };

  const categoryRepository = { findBy: jest.fn() };
  const tagRepository = { findBy: jest.fn() };

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        ContentService,
        { provide: getRepositoryToken(Content), useValue: contentRepository },
        { provide: getRepositoryToken(Category), useValue: categoryRepository },
        { provide: getRepositoryToken(Tag), useValue: tagRepository },
      ],
    }).compile();

    service = moduleRef.get(ContentService);
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('paginates results', async () => {
      qb.getManyAndCount.mockResolvedValue([[{ id: 1 }], 25]);

      const result = await service.findAll({ page: 2, limit: 10 });

      expect(result.meta).toEqual({ total: 25, page: 2, limit: 10, pages: 3 });
      expect(qb.skip).toHaveBeenCalledWith(10);
      expect(qb.take).toHaveBeenCalledWith(10);
    });

    it('forces published-only for anonymous callers', async () => {
      qb.getManyAndCount.mockResolvedValue([[], 0]);

      await service.findAll({ page: 1, limit: 10 }, { publicOnly: true });

      expect(qb.andWhere).toHaveBeenCalledWith('content.status = :status', {
        status: ContentStatus.PUBLISHED,
      });
    });
  });

  describe('findBySlug', () => {
    it('throws NotFound for missing content', async () => {
      contentRepository.findOne.mockResolvedValue(null);

      await expect(service.findBySlug('nope')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('returns found content', async () => {
      const found = { id: 1, slug: 'hello' };
      contentRepository.findOne.mockResolvedValue(found);

      await expect(service.findBySlug('hello')).resolves.toBe(found);
    });
  });

  describe('create', () => {
    it('rejects duplicate slugs', async () => {
      contentRepository.findOne.mockResolvedValue({ id: 9 });

      await expect(
        service.create({ title: 'T', slug: 'taken' }),
      ).rejects.toThrow(ConflictException);
    });

    it('sets publishedAt when created as published', async () => {
      contentRepository.findOne.mockResolvedValue(null);
      categoryRepository.findBy.mockResolvedValue([]);
      tagRepository.findBy.mockResolvedValue([]);
      contentRepository.create.mockImplementation((data: unknown) => data);
      contentRepository.save.mockImplementation((data: unknown) => data);

      const result = await service.create({
        title: 'Hello',
        slug: 'hello',
        status: ContentStatus.PUBLISHED,
      });

      expect(result.publishedAt).toBeInstanceOf(Date);
    });

    it('does not set publishedAt for drafts', async () => {
      contentRepository.findOne.mockResolvedValue(null);
      categoryRepository.findBy.mockResolvedValue([]);
      tagRepository.findBy.mockResolvedValue([]);
      contentRepository.create.mockImplementation((data: unknown) => data);
      contentRepository.save.mockImplementation((data: unknown) => data);

      const result = await service.create({
        title: 'Draft',
        slug: 'draft',
      });

      expect(result.publishedAt).toBeUndefined();
    });
  });

  describe('update', () => {
    it('throws NotFound for missing content', async () => {
      contentRepository.findOne.mockResolvedValue(null);

      await expect(service.update('nope', {})).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('removes existing content', async () => {
      const content = { id: 1, slug: 'bye' };
      contentRepository.findOne.mockResolvedValue(content);
      contentRepository.remove.mockResolvedValue(content);

      await expect(service.remove('bye')).resolves.toBeUndefined();
      expect(contentRepository.remove).toHaveBeenCalledWith(content);
    });
  });
});
