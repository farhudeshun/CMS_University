import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Entry } from './entry.entity';

@Entity('preview_tokens')
export class PreviewToken {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column()
  tokenHash: string;

  @ManyToOne(() => Entry, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entryId' })
  entry: Entry;

  @Column()
  entryId: number;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @Column({ nullable: true })
  createdById?: number;

  @CreateDateColumn()
  createdAt: Date;
}
