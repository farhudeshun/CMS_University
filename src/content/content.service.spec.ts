import { Test } from '@nestjs/testing';
import { EntriesService } from '../entries/entries.service';
import { ContentService } from './content.service';

describe('ContentService compatibility layer', () => {
  let service: ContentService;
  const entriesService = {
    deliveryList: jest.fn(),
    deliveryOne: jest.fn(),
    findAll: jest.fn(),
    create: jest.fn(),
    publish: jest.fn(),
    update: jest.fn(),
    unpublish: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        ContentService,
        { provide: EntriesService, useValue: entriesService },
      ],
    }).compile();
    service = moduleRef.get(ContentService);
    jest.clearAllMocks();
  });

  it('maps published posts for anonymous callers', async () => {
    entriesService.deliveryList.mockResolvedValue({
      items: [
        {
          id: 1,
          slug: 'hello',
          status: 'published',
          data: { title: 'Hello', body: 'Body' },
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
      meta: { total: 1, page: 1, limit: 10, pages: 1 },
    });

    const result = await service.findAll(
      { page: 1, limit: 10 },
      { publicOnly: true },
    );
    expect(result.items[0].title).toBe('Hello');
    expect(entriesService.deliveryList).toHaveBeenCalled();
  });
});
