import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Webhook } from './webhook.entity';

@Entity('webhook_deliveries')
export class WebhookDelivery {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Webhook, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'webhookId' })
  webhook: Webhook;

  @Column()
  webhookId: number;

  @Column()
  event: string;

  @Column({ type: 'int', nullable: true })
  statusCode?: number | null;

  @Column({ default: false })
  success: boolean;

  @Column({ type: 'text', default: '' })
  error: string;

  @CreateDateColumn()
  createdAt: Date;
}
