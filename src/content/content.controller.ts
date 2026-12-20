import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CmsAuthGuard } from '../auth/cms-auth.guard';
import { OptionalCmsAuthGuard } from '../auth/optional-cms-auth.guard';
import type { RequestWithUser } from '../common/types/auth-user';
import { ContentService } from './content.service';
import { CreateContentDto } from './dto/create-content.dto';
import { QueryContentDto } from './dto/query-content.dto';
import { UpdateContentDto } from './dto/update-content.dto';

@ApiTags('content')
@Controller('content')
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  @Get()
  @UseGuards(OptionalCmsAuthGuard)
  findAll(@Query() query: QueryContentDto, @Req() req: RequestWithUser) {
    return this.contentService.findAll(query, {
      publicOnly: !req.user,
      user: req.user,
    });
  }

  @Get(':slug')
  @UseGuards(OptionalCmsAuthGuard)
  findOne(@Param('slug') slug: string, @Req() req: RequestWithUser) {
    return this.contentService.findBySlug(slug, {
      publicOnly: !req.user,
      user: req.user,
    });
  }

  @ApiBearerAuth()
  @UseGuards(CmsAuthGuard)
  @Post()
  create(@Body() dto: CreateContentDto, @Req() req: RequestWithUser) {
    return this.contentService.create(dto, req.user!);
  }

  @ApiBearerAuth()
  @UseGuards(CmsAuthGuard)
  @Put(':slug')
  update(
    @Param('slug') slug: string,
    @Body() dto: UpdateContentDto,
    @Req() req: RequestWithUser,
  ) {
    return this.contentService.update(slug, dto, req.user!);
  }

  @ApiBearerAuth()
  @UseGuards(CmsAuthGuard)
  @Delete(':slug')
  async remove(@Param('slug') slug: string, @Req() req: RequestWithUser) {
    await this.contentService.remove(slug, req.user!);
    return { success: true };
  }
}
