import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { CmsAuthGuard } from '../auth/cms-auth.guard';
import { Role, Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { AccessScope } from './permission.entity';
import { PermissionsService } from './permissions.service';

class UpsertPermissionDto {
  @IsEnum(Role)
  role: Role;

  @IsString()
  collectionSlug: string;

  @IsOptional()
  @IsBoolean()
  canCreate?: boolean;

  @IsOptional()
  @IsBoolean()
  canRead?: boolean;

  @IsOptional()
  @IsBoolean()
  canUpdate?: boolean;

  @IsOptional()
  @IsBoolean()
  canDelete?: boolean;

  @IsOptional()
  @IsBoolean()
  canPublish?: boolean;

  @IsOptional()
  @IsEnum(AccessScope)
  readScope?: AccessScope;

  @IsOptional()
  @IsEnum(AccessScope)
  updateScope?: AccessScope;

  @IsOptional()
  @IsEnum(AccessScope)
  deleteScope?: AccessScope;
}

@ApiTags('permissions')
@ApiBearerAuth()
@UseGuards(CmsAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('permissions')
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  @Get()
  findAll() {
    return this.permissionsService.findAll();
  }

  @Put()
  upsert(@Body() dto: UpsertPermissionDto) {
    return this.permissionsService.upsert(dto);
  }
}
