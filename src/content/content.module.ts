import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { EntriesModule } from '../entries/entries.module';
import {
  CategoriesController,
  TagsController,
} from './taxonomy.compat.controller';
import { ContentController } from './content.controller';
import { ContentService } from './content.service';

@Module({
  imports: [EntriesModule, AuthModule],
  controllers: [ContentController, CategoriesController, TagsController],
  providers: [ContentService],
  exports: [ContentService],
})
export class ContentModule {}
