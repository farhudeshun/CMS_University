import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { QueryEntriesDto } from './dto/entry.dto';
import { EntriesService } from './entries.service';

@ApiTags('delivery')
@Controller('delivery')
export class DeliveryController {
  constructor(private readonly entriesService: EntriesService) {}

  @Get(':collection')
  list(
    @Param('collection') collection: string,
    @Query() query: QueryEntriesDto,
  ) {
    return this.entriesService.deliveryList(collection, query);
  }

  @Get(':collection/:slugOrId')
  one(
    @Param('collection') collection: string,
    @Param('slugOrId') slugOrId: string,
    @Query('locale') locale?: string,
    @Query('populate') populate?: string,
    @Query('preview') preview?: string,
  ) {
    return this.entriesService.deliveryOne(collection, slugOrId, {
      locale,
      populate,
      preview,
    });
  }
}
