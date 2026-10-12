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
import { Category } from './category.entity';
import { CreateTaxonomyDto } from './dto/create-taxonomy.dto';

@ApiTags('categories')
@Controller('categories')
export class CategoriesController {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
  ) {}

  @Get()
  findAll() {
    return this.categoryRepository.find({ order: { name: 'ASC' } });
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.EDITOR)
  @Post()
  async create(@Body() dto: CreateTaxonomyDto) {
    const existing = await this.categoryRepository.findOne({
      where: [{ slug: dto.slug }, { name: dto.name }],
    });
    if (existing) {
      throw new ConflictException('Category with this name or slug exists');
    }
    return this.categoryRepository.save(this.categoryRepository.create(dto));
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.EDITOR)
  @Put(':slug')
  async update(@Param('slug') slug: string, @Body() dto: CreateTaxonomyDto) {
    const category = await this.categoryRepository.findOne({
      where: { slug },
    });
    if (!category) throw new NotFoundException(`Category "${slug}" not found`);
    Object.assign(category, dto);
    return this.categoryRepository.save(category);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.EDITOR)
  @Delete(':slug')
  async remove(@Param('slug') slug: string) {
    const category = await this.categoryRepository.findOne({
      where: { slug },
    });
    if (!category) throw new NotFoundException(`Category "${slug}" not found`);
    await this.categoryRepository.remove(category);
    return { success: true };
  }
}
