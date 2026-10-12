import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CategoriesController } from './categories.controller';
import { Category } from './category.entity';
import { Content } from './content.entity';
import { ContentController } from './content.controller';
import { ContentService } from './content.service';
import { TagsController } from './tags.controller';
import { Tag } from './tag.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Content, Category, Tag])],
  controllers: [ContentController, CategoriesController, TagsController],
  providers: [ContentService],
  exports: [ContentService],
})
export class ContentModule {}
