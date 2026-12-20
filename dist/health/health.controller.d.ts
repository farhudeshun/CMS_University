import { HealthCheckResult, HealthCheckService, TypeOrmHealthIndicator } from '@nestjs/terminus';
import { StorageService } from '../media/storage/storage.service';
export declare class HealthController {
    private readonly health;
    private readonly db;
    private readonly storage;
    constructor(health: HealthCheckService, db: TypeOrmHealthIndicator, storage: StorageService);
    check(): Promise<HealthCheckResult>;
    private storageCheck;
}
