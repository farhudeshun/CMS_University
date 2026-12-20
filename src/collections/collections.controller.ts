import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuditService } from '../audit/audit.service';
import { CmsAuthGuard } from '../auth/cms-auth.guard';
import { Role, Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import type { RequestWithUser } from '../common/types/auth-user';
import { CollectionsService } from './collections.service';
import { CreateCollectionDto, UpdateCollectionDto } from './dto/collection.dto';

@ApiTags('collections')
@ApiBearerAuth()
@UseGuards(CmsAuthGuard, RolesGuard)
@Controller('collections')
export class CollectionsController {
  constructor(
    private readonly collectionsService: CollectionsService,
    private readonly auditService: AuditService,
  ) {}

  @Get()
  findAll() {
    return this.collectionsService.findAll();
  }

  @Get(':slug')
  findOne(@Param('slug') slug: string) {
    return this.collectionsService.findBySlug(slug);
  }

  @Roles(Role.ADMIN)
  @Post()
  async create(@Body() dto: CreateCollectionDto, @Req() req: RequestWithUser) {
    const collection = await this.collectionsService.create(dto);
    await this.auditService.record({
      actorId: req.user?.id,
      actorEmail: req.user?.email,
      action: 'collection.create',
      resourceType: 'collection',
      resourceId: collection.slug,
    });
    return collection;
  }

  @Roles(Role.ADMIN)
  @Put(':slug')
  async update(
    @Param('slug') slug: string,
    @Body() dto: UpdateCollectionDto,
    @Req() req: RequestWithUser,
  ) {
    const collection = await this.collectionsService.update(slug, dto);
    await this.auditService.record({
      actorId: req.user?.id,
      actorEmail: req.user?.email,
      action: 'collection.update',
      resourceType: 'collection',
      resourceId: collection.slug,
    });
    return collection;
  }

  @Roles(Role.ADMIN)
  @Delete(':slug')
  async remove(@Param('slug') slug: string, @Req() req: RequestWithUser) {
    await this.collectionsService.remove(slug);
    await this.auditService.record({
      actorId: req.user?.id,
      actorEmail: req.user?.email,
      action: 'collection.delete',
      resourceType: 'collection',
      resourceId: slug,
    });
    return { success: true };
  }
}
