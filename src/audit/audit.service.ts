import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { paginate, parsePageLimit } from '../common/pagination';
import { AuditLog } from './audit-log.entity';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly auditRepository: Repository<AuditLog>,
  ) {}

  async record(input: {
    actorId?: number;
    actorEmail?: string;
    action: string;
    resourceType: string;
    resourceId?: string | number;
    metadata?: Record<string, unknown>;
    ip?: string;
  }): Promise<void> {
    await this.auditRepository.save(
      this.auditRepository.create({
        actorId: input.actorId,
        actorEmail: input.actorEmail,
        action: input.action,
        resourceType: input.resourceType,
        resourceId:
          input.resourceId === undefined ? undefined : String(input.resourceId),
        metadata: input.metadata ?? {},
        ip: input.ip,
      }),
    );
  }

  async findAll(query: {
    page?: number;
    limit?: number;
    action?: string;
    resourceType?: string;
  }) {
    const { page, limit } = parsePageLimit(query.page, query.limit);
    const qb = this.auditRepository
      .createQueryBuilder('audit')
      .orderBy('audit.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (query.action) {
      qb.andWhere('audit.action = :action', { action: query.action });
    }
    if (query.resourceType) {
      qb.andWhere('audit.resourceType = :resourceType', {
        resourceType: query.resourceType,
      });
    }

    const [items, total] = await qb.getManyAndCount();
    return paginate(items, total, page, limit);
  }
}
