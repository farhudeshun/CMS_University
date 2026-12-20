import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsArray, IsEnum, IsOptional, IsString } from 'class-validator';
import { Role, Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import type { RequestWithUser } from '../common/types/auth-user';
import { ApiTokenScope } from './api-token.entity';
import { ApiTokensService } from './api-tokens.service';
import { CmsAuthGuard } from './cms-auth.guard';

class CreateApiTokenDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @IsOptional()
  @IsArray()
  @IsEnum(ApiTokenScope, { each: true })
  scopes?: ApiTokenScope[];

  @IsOptional()
  @IsString()
  expiresAt?: string;
}

@ApiTags('api-tokens')
@ApiBearerAuth()
@UseGuards(CmsAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('api-tokens')
export class ApiTokensController {
  constructor(private readonly apiTokensService: ApiTokensService) {}

  @Get()
  list() {
    return this.apiTokensService.list();
  }

  @Post()
  create(@Body() dto: CreateApiTokenDto, @Req() req: RequestWithUser) {
    return this.apiTokensService.create({
      ...dto,
      createdById: req.user?.id,
    });
  }

  @Delete(':id')
  async revoke(@Param('id', ParseIntPipe) id: number) {
    await this.apiTokensService.revoke(id);
    return { success: true };
  }
}
