import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role, Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';
import { ContentService } from './content.service';
import { CreateContentDto } from './dto/create-content.dto';
import { QueryContentDto } from './dto/query-content.dto';
import { UpdateContentDto } from './dto/update-content.dto';

interface RequestWithUser {
  user?: { id: number; email: string; role: Role };
}

@ApiTags('content')
@Controller('content')
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  /**
   * Public: only published content is visible unless the caller presents
   * a valid JWT, in which case drafts are included as well.
   */
  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  @UseInterceptors(ClassSerializerInterceptor)
  findAll(@Query() query: QueryContentDto, @Req() req: RequestWithUser) {
    return this.contentService.findAll(query, {
      publicOnly: !req.user,
    });
  }

  @Get(':slug')
  @UseGuards(OptionalJwtAuthGuard)
  @UseInterceptors(ClassSerializerInterceptor)
  findOne(@Param('slug') slug: string, @Req() req: RequestWithUser) {
    return this.contentService.findBySlug(slug, {
      publicOnly: !req.user,
    });
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @UseInterceptors(ClassSerializerInterceptor)
  @Roles(Role.ADMIN, Role.EDITOR, Role.AUTHOR)
  @Post()
  create(@Body() dto: CreateContentDto, @Req() req: RequestWithUser) {
    return this.contentService.create(dto, req.user?.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @UseInterceptors(ClassSerializerInterceptor)
  @Roles(Role.ADMIN, Role.EDITOR)
  @Put(':slug')
  update(@Param('slug') slug: string, @Body() dto: UpdateContentDto) {
    return this.contentService.update(slug, dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.EDITOR)
  @Delete(':slug')
  remove(@Param('slug') slug: string) {
    return this.contentService.remove(slug);
  }
}
