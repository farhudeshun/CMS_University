import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from '../audit/audit.module';
import { AuthModule } from '../auth/auth.module';
import { CollectionsModule } from '../collections/collections.module';
import { LocalesModule } from '../locales/locales.module';
import { Media } from '../media/media.entity';
import { PermissionsModule } from '../permissions/permissions.module';
import { WebhooksModule } from '../webhooks/webhooks.module';
import { DeliveryController } from './delivery.controller';
import { EntriesController } from './entries.controller';
import { EntriesService } from './entries.service';
import { EntryRevision } from './entry-revision.entity';
import { Entry } from './entry.entity';
import { PreviewToken } from './preview-token.entity';
import { PublishScheduler } from './publish.scheduler';

@Module({
  imports: [
    TypeOrmModule.forFeature([Entry, EntryRevision, PreviewToken, Media]),
    CollectionsModule,
    LocalesModule,
    PermissionsModule,
    AuditModule,
    WebhooksModule,
    AuthModule,
  ],
  controllers: [EntriesController, DeliveryController],
  providers: [EntriesService, PublishScheduler],
  exports: [EntriesService],
})
export class EntriesModule {}
