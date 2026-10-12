import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import { ContentStatus } from '../content.entity';

export class CreateContentDto {
  @ApiProperty({ example: 'My first post' })
  @IsString()
  @MinLength(1)
  title: string;

  @ApiProperty({ example: 'my-first-post' })
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'slug must be lowercase kebab-case',
  })
  slug: string;

  @ApiPropertyOptional({ example: 'Hello world…' })
  @IsOptional()
  @IsString()
  body?: string;

  @ApiPropertyOptional({ enum: ContentStatus, default: ContentStatus.DRAFT })
  @IsOptional()
  @IsEnum(ContentStatus)
  status?: ContentStatus;

  @ApiPropertyOptional({
    type: [String],
    description: 'Category slugs (must already exist)',
    example: ['news'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  categorySlugs?: string[];

  @ApiPropertyOptional({
    type: [String],
    description: 'Tag slugs (must already exist)',
    example: ['announcement'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tagSlugs?: string[];
}
