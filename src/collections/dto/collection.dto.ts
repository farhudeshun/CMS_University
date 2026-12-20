import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { CollectionKind } from '../collection.entity';
import { FIELD_TYPES } from '../field.types';
import type { FieldType } from '../field.types';

export class FieldDefinitionDto {
  @ApiProperty()
  @IsString()
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  label?: string;

  @ApiProperty({ enum: FIELD_TYPES })
  @IsEnum(FIELD_TYPES)
  type: FieldType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  required?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  unique?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  localized?: boolean;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  enumValues?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  relationCollection?: string;

  @ApiPropertyOptional()
  @IsOptional()
  defaultValue?: unknown;

  @ApiPropertyOptional()
  @IsOptional()
  min?: number;

  @ApiPropertyOptional()
  @IsOptional()
  max?: number;
}

export class CreateCollectionDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  name: string;

  @ApiProperty({ example: 'posts' })
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  slug: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ enum: CollectionKind })
  @IsOptional()
  @IsEnum(CollectionKind)
  kind?: CollectionKind;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  draftAndPublish?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  localized?: boolean;

  @ApiProperty({ type: [FieldDefinitionDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FieldDefinitionDto)
  fields: FieldDefinitionDto[];
}

export class UpdateCollectionDto extends PartialType(CreateCollectionDto) {}
