import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Role } from '../common/decorators/roles.decorator';

export enum AccessScope {
  OWN = 'own',
  ANY = 'any',
}

@Entity('permissions')
@Index(['role', 'collectionSlug'], { unique: true })
export class Permission {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'enum', enum: Role })
  role: Role;

  @Column()
  collectionSlug: string;

  @Column({ default: false })
  canCreate: boolean;

  @Column({ default: false })
  canRead: boolean;

  @Column({ default: false })
  canUpdate: boolean;

  @Column({ default: false })
  canDelete: boolean;

  @Column({ default: false })
  canPublish: boolean;

  @Column({ type: 'enum', enum: AccessScope, default: AccessScope.ANY })
  readScope: AccessScope;

  @Column({ type: 'enum', enum: AccessScope, default: AccessScope.ANY })
  updateScope: AccessScope;

  @Column({ type: 'enum', enum: AccessScope, default: AccessScope.ANY })
  deleteScope: AccessScope;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
