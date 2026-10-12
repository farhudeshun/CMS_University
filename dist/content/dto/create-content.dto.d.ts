import { ContentStatus } from '../content.entity';
export declare class CreateContentDto {
    title: string;
    slug: string;
    body?: string;
    status?: ContentStatus;
    categorySlugs?: string[];
    tagSlugs?: string[];
}
