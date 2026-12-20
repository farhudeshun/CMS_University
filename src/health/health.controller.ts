import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckResult,
  HealthCheckService,
  HealthIndicatorResult,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import { ApiTags } from '@nestjs/swagger';
import { StorageService } from '../media/storage/storage.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly db: TypeOrmHealthIndicator,
    private readonly storage: StorageService,
  ) {}

  @Get()
  @HealthCheck()
  check(): Promise<HealthCheckResult> {
    return this.health.check([
      () => this.db.pingCheck('database'),
      () => this.storageCheck('storage'),
    ]);
  }

  private async storageCheck(key: string): Promise<HealthIndicatorResult> {
    const up = await this.storage.ping();
    if (!up) {
      return { [key]: { status: 'down' } };
    }
    return { [key]: { status: 'up' } };
  }
}
