import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Entry, EntryStatus } from './entry.entity';

@Entity('entry_revisions')
@Index(['entryId', 'version'], { unique: true })
export class EntryRevision {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Entry, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entryId' })
  entry: Entry;

  @Column()
  entryId: number;

  @Column({ type: 'int' })
  version: number;

  @Column({ type: 'jsonb' })
  data: Record<string, unknown>;

  @Column({ type: 'jsonb', nullable: true })
  publishedData?: Record<string, unknown> | null;

  @Column({ type: 'enum', enum: EntryStatus })
  status: EntryStatus;

  @Column({ nullable: true })
  slug?: string;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'createdById' })
  createdBy?: User;

  @Column({ nullable: true })
  createdById?: number;

  @Column({ type: 'text', default: '' })
  note: string;

  @CreateDateColumn()
  createdAt: Date;
}
