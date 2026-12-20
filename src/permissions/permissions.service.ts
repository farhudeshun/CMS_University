import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../common/decorators/roles.decorator';
import { AuthUser } from '../common/types/auth-user';
import { AccessScope, Permission } from './permission.entity';

export type PermissionAction =
  'create' | 'read' | 'update' | 'delete' | 'publish';

@Injectable()
export class PermissionsService {
  constructor(
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
  ) {}

  findAll(): Promise<Permission[]> {
    return this.permissionRepository.find({
      order: { role: 'ASC', collectionSlug: 'ASC' },
    });
  }

  async upsert(
    input: Partial<Permission> & { role: Role; collectionSlug: string },
  ) {
    const existing = await this.permissionRepository.findOne({
      where: { role: input.role, collectionSlug: input.collectionSlug },
    });
    if (existing) {
      Object.assign(existing, input);
      return this.permissionRepository.save(existing);
    }
    return this.permissionRepository.save(
      this.permissionRepository.create(input),
    );
  }

  async assert(
    user: AuthUser | undefined,
    action: PermissionAction,
    collectionSlug: string,
    ownerId?: number,
  ): Promise<Permission | null> {
    if (!user) {
      throw new ForbiddenException('Authentication required');
    }
    if (user.role === Role.ADMIN) {
      return null;
    }

    const permission =
      (await this.permissionRepository.findOne({
        where: { role: user.role, collectionSlug },
      })) ??
      (await this.permissionRepository.findOne({
        where: { role: user.role, collectionSlug: '*' },
      }));

    if (!permission) {
      throw new ForbiddenException('Insufficient permissions');
    }

    const allowed =
      (action === 'create' && permission.canCreate) ||
      (action === 'read' && permission.canRead) ||
      (action === 'update' && permission.canUpdate) ||
      (action === 'delete' && permission.canDelete) ||
      (action === 'publish' && permission.canPublish);

    if (!allowed) {
      throw new ForbiddenException('Insufficient permissions');
    }

    const scope =
      action === 'read'
        ? permission.readScope
        : action === 'update' || action === 'publish'
          ? permission.updateScope
          : action === 'delete'
            ? permission.deleteScope
            : AccessScope.ANY;

    if (
      scope === AccessScope.OWN &&
      ownerId !== undefined &&
      ownerId !== user.id
    ) {
      throw new ForbiddenException('You can only access your own entries');
    }

    return permission;
  }

  async scopeFor(
    user: AuthUser,
    action: 'read' | 'update' | 'delete',
    collectionSlug: string,
  ): Promise<AccessScope> {
    if (user.role === Role.ADMIN) return AccessScope.ANY;
    const permission =
      (await this.permissionRepository.findOne({
        where: { role: user.role, collectionSlug },
      })) ??
      (await this.permissionRepository.findOne({
        where: { role: user.role, collectionSlug: '*' },
      }));
    if (!permission) return AccessScope.OWN;
    if (action === 'read') return permission.readScope;
    if (action === 'update') return permission.updateScope;
    return permission.deleteScope;
  }
}
