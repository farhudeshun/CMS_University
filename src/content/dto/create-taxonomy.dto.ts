import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches, MinLength } from 'class-validator';

export class CreateTaxonomyDto {
  @ApiProperty({ example: 'News' })
  @IsString()
  @MinLength(1)
  name: string;

  @ApiProperty({ example: 'news' })
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'slug must be lowercase kebab-case',
  })
  slug: string;
}
