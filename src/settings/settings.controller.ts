import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CmsAuthGuard } from '../auth/cms-auth.guard';
import { Role, Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { SettingsService } from './settings.service';

@ApiTags('settings')
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get('public')
  async publicSettings() {
    const all = await this.settingsService.getAll();
    return {
      siteName: all.siteName,
      defaultLocale: all.defaultLocale,
    };
  }

  @ApiBearerAuth()
  @UseGuards(CmsAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Get()
  getAll() {
    return this.settingsService.getAll();
  }

  @ApiBearerAuth()
  @UseGuards(CmsAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Put()
  update(@Body() body: Record<string, unknown>) {
    return this.settingsService.setMany(body);
  }
}
