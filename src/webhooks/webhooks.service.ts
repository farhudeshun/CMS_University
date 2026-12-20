import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { hmacSha256, randomToken } from '../common/crypto';
import { WebhookDelivery } from './webhook-delivery.entity';
import { Webhook, WebhookEvent } from './webhook.entity';

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(
    @InjectRepository(Webhook)
    private readonly webhookRepository: Repository<Webhook>,
    @InjectRepository(WebhookDelivery)
    private readonly deliveryRepository: Repository<WebhookDelivery>,
  ) {}

  findAll(): Promise<Webhook[]> {
    return this.webhookRepository.find({ order: { createdAt: 'DESC' } });
  }

  async create(input: {
    name: string;
    url: string;
    events: WebhookEvent[];
    secret?: string;
  }): Promise<Webhook> {
    return this.webhookRepository.save(
      this.webhookRepository.create({
        ...input,
        secret: input.secret ?? randomToken(24),
        enabled: true,
      }),
    );
  }

  async update(
    id: number,
    input: Partial<Pick<Webhook, 'name' | 'url' | 'events' | 'enabled'>>,
  ): Promise<Webhook> {
    const webhook = await this.webhookRepository.findOne({ where: { id } });
    if (!webhook) throw new NotFoundException(`Webhook #${id} not found`);
    Object.assign(webhook, input);
    return this.webhookRepository.save(webhook);
  }

  async remove(id: number): Promise<void> {
    const webhook = await this.webhookRepository.findOne({ where: { id } });
    if (!webhook) throw new NotFoundException(`Webhook #${id} not found`);
    await this.webhookRepository.remove(webhook);
  }

  deliveries(webhookId: number): Promise<WebhookDelivery[]> {
    return this.deliveryRepository.find({
      where: { webhookId },
      order: { createdAt: 'DESC' },
      take: 50,
    });
  }

  async dispatch(
    event: WebhookEvent,
    payload: Record<string, unknown>,
  ): Promise<void> {
    const hooks = await this.webhookRepository.find({
      where: { enabled: true },
    });
    const matching = hooks.filter((hook) => hook.events.includes(event));
    await Promise.all(
      matching.map((hook) => this.deliver(hook, event, payload)),
    );
  }

  private async deliver(
    hook: Webhook,
    event: WebhookEvent,
    payload: Record<string, unknown>,
  ): Promise<void> {
    const body = JSON.stringify({
      event,
      sentAt: new Date().toISOString(),
      data: payload,
    });
    const signature = hmacSha256(hook.secret, body);
    try {
      const response = await fetch(hook.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CMS-Event': event,
          'X-CMS-Signature': signature,
        },
        body,
      });
      await this.deliveryRepository.save(
        this.deliveryRepository.create({
          webhookId: hook.id,
          event,
          statusCode: response.status,
          success: response.ok,
          error: response.ok ? '' : `HTTP ${response.status}`,
        }),
      );
    } catch (err) {
      this.logger.warn(`Webhook ${hook.id} failed: ${String(err)}`);
      await this.deliveryRepository.save(
        this.deliveryRepository.create({
          webhookId: hook.id,
          event,
          success: false,
          error: String(err),
        }),
      );
    }
  }
}
