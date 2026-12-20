import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { EntriesService } from './entries.service';

@Injectable()
export class PublishScheduler implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PublishScheduler.name);
  private timer?: NodeJS.Timeout;

  constructor(private readonly entriesService: EntriesService) {}

  onModuleInit(): void {
    this.timer = setInterval(() => {
      void this.tick();
    }, 30_000);
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private async tick(): Promise<void> {
    try {
      const count = await this.entriesService.publishDue();
      if (count > 0) {
        this.logger.log(
          `Published ${count} scheduled entr${count === 1 ? 'y' : 'ies'}`,
        );
      }
    } catch (err) {
      this.logger.warn(`Scheduled publish failed: ${String(err)}`);
    }
  }
}
