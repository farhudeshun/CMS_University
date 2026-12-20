import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { FieldDefinition } from './field.types';

export enum CollectionKind {
  COLLECTION = 'collection',
  SINGLE = 'single',
}

@Entity('collections')
export class Collection {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ unique: true })
  slug: string;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({
    type: 'enum',
    enum: CollectionKind,
    default: CollectionKind.COLLECTION,
  })
  kind: CollectionKind;

  @Column({ default: true })
  draftAndPublish: boolean;

  @Column({ default: true })
  localized: boolean;

  @Column({ type: 'jsonb', default: [] })
  fields: FieldDefinition[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
