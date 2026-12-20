import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CmsAuthGuard } from '../auth/cms-auth.guard';
import type { RequestWithUser } from '../common/types/auth-user';
import { EntriesService } from '../entries/entries.service';
import { CreateTaxonomyDto } from './dto/create-taxonomy.dto';

function toTaxonomy(entry: {
  id: number;
  data: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: entry.id,
    name: entry.data.name,
    slug: entry.data.slug,
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt,
  };
}

async function listTaxonomy(
  entriesService: EntriesService,
  collection: 'categories' | 'tags',
) {
  const result = await entriesService.deliveryList(collection, { limit: 100 });
  return result.items.map((item) => toTaxonomy(item));
}

async function createTaxonomy(
  entriesService: EntriesService,
  collection: 'categories' | 'tags',
  dto: CreateTaxonomyDto,
  req: RequestWithUser,
) {
  const created = await entriesService.create(
    collection,
    { slug: dto.slug, data: { name: dto.name, slug: dto.slug } },
    req.user!,
  );
  const published = await entriesService.publish(
    collection,
    created.id,
    req.user!,
  );
  return toTaxonomy(published);
}

async function updateTaxonomy(
  entriesService: EntriesService,
  collection: 'categories' | 'tags',
  slug: string,
  dto: CreateTaxonomyDto,
  req: RequestWithUser,
) {
  const current = await entriesService.deliveryOne(collection, slug, {});
  const updated = await entriesService.update(
    collection,
    current.id,
    { slug: dto.slug, data: { name: dto.name, slug: dto.slug } },
    req.user!,
  );
  const published = await entriesService.publish(
    collection,
    updated.id,
    req.user!,
  );
  return toTaxonomy(published);
}

async function removeTaxonomy(
  entriesService: EntriesService,
  collection: 'categories' | 'tags',
  slug: string,
  req: RequestWithUser,
) {
  try {
    const current = await entriesService.deliveryOne(collection, slug, {});
    await entriesService.remove(collection, current.id, req.user!);
  } catch {
    throw new NotFoundException(`${collection} "${slug}" not found`);
  }
  return { success: true };
}

@ApiTags('categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly entriesService: EntriesService) {}

  @Get()
  findAll() {
    return listTaxonomy(this.entriesService, 'categories');
  }

  @ApiBearerAuth()
  @UseGuards(CmsAuthGuard)
  @Post()
  create(@Body() dto: CreateTaxonomyDto, @Req() req: RequestWithUser) {
    return createTaxonomy(this.entriesService, 'categories', dto, req);
  }

  @ApiBearerAuth()
  @UseGuards(CmsAuthGuard)
  @Put(':slug')
  update(
    @Param('slug') slug: string,
    @Body() dto: CreateTaxonomyDto,
    @Req() req: RequestWithUser,
  ) {
    return updateTaxonomy(this.entriesService, 'categories', slug, dto, req);
  }

  @ApiBearerAuth()
  @UseGuards(CmsAuthGuard)
  @Delete(':slug')
  remove(@Param('slug') slug: string, @Req() req: RequestWithUser) {
    return removeTaxonomy(this.entriesService, 'categories', slug, req);
  }
}

@ApiTags('tags')
@Controller('tags')
export class TagsController {
  constructor(private readonly entriesService: EntriesService) {}

  @Get()
  findAll() {
    return listTaxonomy(this.entriesService, 'tags');
  }

  @ApiBearerAuth()
  @UseGuards(CmsAuthGuard)
  @Post()
  create(@Body() dto: CreateTaxonomyDto, @Req() req: RequestWithUser) {
    return createTaxonomy(this.entriesService, 'tags', dto, req);
  }

  @ApiBearerAuth()
  @UseGuards(CmsAuthGuard)
  @Put(':slug')
  update(
    @Param('slug') slug: string,
    @Body() dto: CreateTaxonomyDto,
    @Req() req: RequestWithUser,
  ) {
    return updateTaxonomy(this.entriesService, 'tags', slug, dto, req);
  }

  @ApiBearerAuth()
  @UseGuards(CmsAuthGuard)
  @Delete(':slug')
  remove(@Param('slug') slug: string, @Req() req: RequestWithUser) {
    return removeTaxonomy(this.entriesService, 'tags', slug, req);
  }
}
