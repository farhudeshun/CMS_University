import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CmsAuthGuard } from '../auth/cms-auth.guard';
import type { RequestWithUser } from '../common/types/auth-user';
import {
  CreateEntryDto,
  QueryEntriesDto,
  ScheduleEntryDto,
  UpdateEntryDto,
} from './dto/entry.dto';
import { EntriesService } from './entries.service';

@ApiTags('entries')
@ApiBearerAuth()
@UseGuards(CmsAuthGuard)
@Controller('collections/:collection/entries')
export class EntriesController {
  constructor(private readonly entriesService: EntriesService) {}

  @Get()
  findAll(
    @Param('collection') collection: string,
    @Query() query: QueryEntriesDto,
    @Req() req: RequestWithUser,
  ) {
    return this.entriesService.findAll(collection, query, req.user!);
  }

  @Get(':id')
  findOne(
    @Param('collection') collection: string,
    @Param('id', ParseIntPipe) id: number,
    @Query('populate') populate: string | undefined,
    @Req() req: RequestWithUser,
  ) {
    return this.entriesService.findOne(collection, id, req.user!, populate);
  }

  @Post()
  create(
    @Param('collection') collection: string,
    @Body() dto: CreateEntryDto,
    @Req() req: RequestWithUser,
  ) {
    return this.entriesService.create(collection, dto, req.user!);
  }

  @Put(':id')
  update(
    @Param('collection') collection: string,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateEntryDto,
    @Req() req: RequestWithUser,
  ) {
    return this.entriesService.update(collection, id, dto, req.user!);
  }

  @Delete(':id')
  async remove(
    @Param('collection') collection: string,
    @Param('id', ParseIntPipe) id: number,
    @Req() req: RequestWithUser,
  ) {
    await this.entriesService.remove(collection, id, req.user!);
    return { success: true };
  }

  @Post(':id/publish')
  publish(
    @Param('collection') collection: string,
    @Param('id', ParseIntPipe) id: number,
    @Req() req: RequestWithUser,
  ) {
    return this.entriesService.publish(collection, id, req.user!);
  }

  @Post(':id/unpublish')
  unpublish(
    @Param('collection') collection: string,
    @Param('id', ParseIntPipe) id: number,
    @Req() req: RequestWithUser,
  ) {
    return this.entriesService.unpublish(collection, id, req.user!);
  }

  @Post(':id/schedule')
  schedule(
    @Param('collection') collection: string,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ScheduleEntryDto,
    @Req() req: RequestWithUser,
  ) {
    return this.entriesService.schedule(
      collection,
      id,
      dto.scheduledAt,
      req.user!,
    );
  }

  @Get(':id/revisions')
  revisions(
    @Param('collection') collection: string,
    @Param('id', ParseIntPipe) id: number,
    @Req() req: RequestWithUser,
  ) {
    return this.entriesService.revisions(collection, id, req.user!);
  }

  @Post(':id/revisions/:version/restore')
  restore(
    @Param('collection') collection: string,
    @Param('id', ParseIntPipe) id: number,
    @Param('version', ParseIntPipe) version: number,
    @Req() req: RequestWithUser,
  ) {
    return this.entriesService.restore(collection, id, version, req.user!);
  }

  @Post(':id/preview-token')
  previewToken(
    @Param('collection') collection: string,
    @Param('id', ParseIntPipe) id: number,
    @Req() req: RequestWithUser,
  ) {
    return this.entriesService.createPreviewToken(collection, id, req.user!);
  }
}
