import { ContentStatus } from '../content.entity';
export declare class QueryContentDto {
    page?: number;
    limit?: number;
    status?: ContentStatus;
    category?: string;
    tag?: string;
    search?: string;
}
