import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role, Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateTaxonomyDto } from './dto/create-taxonomy.dto';
import { Tag } from './tag.entity';

@ApiTags('tags')
@Controller('tags')
export class TagsController {
  constructor(
    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
  ) {}

  @Get()
  findAll() {
    return this.tagRepository.find({ order: { name: 'ASC' } });
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.EDITOR)
  @Post()
  async create(@Body() dto: CreateTaxonomyDto) {
    const existing = await this.tagRepository.findOne({
      where: [{ slug: dto.slug }, { name: dto.name }],
    });
    if (existing) {
      throw new ConflictException('Tag with this name or slug exists');
    }
    return this.tagRepository.save(this.tagRepository.create(dto));
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.EDITOR)
  @Put(':slug')
  async update(@Param('slug') slug: string, @Body() dto: CreateTaxonomyDto) {
    const tag = await this.tagRepository.findOne({ where: { slug } });
    if (!tag) throw new NotFoundException(`Tag "${slug}" not found`);
    Object.assign(tag, dto);
    return this.tagRepository.save(tag);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.EDITOR)
  @Delete(':slug')
  async remove(@Param('slug') slug: string) {
    const tag = await this.tagRepository.findOne({ where: { slug } });
    if (!tag) throw new NotFoundException(`Tag "${slug}" not found`);
    await this.tagRepository.remove(tag);
    return { success: true };
  }
}
