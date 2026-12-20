import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Role } from '../common/decorators/roles.decorator';
import { User } from '../users/user.entity';

export enum ApiTokenScope {
  DELIVERY = 'delivery',
  MANAGEMENT = 'management',
}

@Entity('api_tokens')
export class ApiToken {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Index()
  @Column()
  prefix: string;

  @Column()
  tokenHash: string;

  @Column({ type: 'enum', enum: Role, default: Role.EDITOR })
  role: Role;

  @Column({ type: 'jsonb', default: ['management'] })
  scopes: ApiTokenScope[];

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'createdById' })
  createdBy?: User;

  @Column({ nullable: true })
  createdById?: number;

  @Column({ type: 'timestamptz', nullable: true })
  expiresAt?: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  lastUsedAt?: Date | null;

  @Column({ default: false })
  revoked: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
