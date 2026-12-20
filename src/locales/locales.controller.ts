import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, Matches } from 'class-validator';
import { CmsAuthGuard } from '../auth/cms-auth.guard';
import { Role, Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { LocalesService } from './locales.service';

class CreateLocaleDto {
  @IsString()
  @Matches(/^[a-z]{2}(?:-[A-Z]{2})?$/)
  code: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

class UpdateLocaleDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

@ApiTags('locales')
@Controller('locales')
export class LocalesController {
  constructor(private readonly localesService: LocalesService) {}

  @Get()
  findAll() {
    return this.localesService.findAll();
  }

  @ApiBearerAuth()
  @UseGuards(CmsAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post()
  create(@Body() dto: CreateLocaleDto) {
    return this.localesService.create(dto);
  }

  @ApiBearerAuth()
  @UseGuards(CmsAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Put(':code')
  update(@Param('code') code: string, @Body() dto: UpdateLocaleDto) {
    return this.localesService.update(code, dto);
  }

  @ApiBearerAuth()
  @UseGuards(CmsAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Delete(':code')
  async remove(@Param('code') code: string) {
    await this.localesService.remove(code);
    return { success: true };
  }
}
