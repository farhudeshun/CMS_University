import type { RequestWithUser } from '../common/types/auth-user';
import { ContentService } from './content.service';
import { CreateContentDto } from './dto/create-content.dto';
import { QueryContentDto } from './dto/query-content.dto';
import { UpdateContentDto } from './dto/update-content.dto';
export declare class ContentController {
    private readonly contentService;
    constructor(contentService: ContentService);
    findAll(query: QueryContentDto, req: RequestWithUser): Promise<{
        items: {
            id: number;
            title: unknown;
            slug: unknown;
            body: {};
            status: string;
            publishedAt: Date | null | undefined;
            author: {
                id: number;
                email: string;
                name?: string;
            } | undefined;
            categories: {};
            tags: {};
            createdAt: Date;
            updatedAt: Date;
        }[];
        meta: {
            total: number;
            page: number;
            limit: number;
            pages: number;
        };
    }>;
    findOne(slug: string, req: RequestWithUser): Promise<{
        id: number;
        title: unknown;
        slug: unknown;
        body: {};
        status: string;
        publishedAt: Date | null | undefined;
        author: {
            id: number;
            email: string;
            name?: string;
        } | undefined;
        categories: {};
        tags: {};
        createdAt: Date;
        updatedAt: Date;
    }>;
    create(dto: CreateContentDto, req: RequestWithUser): Promise<{
        id: number;
        title: unknown;
        slug: unknown;
        body: {};
        status: string;
        publishedAt: Date | null | undefined;
        author: {
            id: number;
            email: string;
            name?: string;
        } | undefined;
        categories: {};
        tags: {};
        createdAt: Date;
        updatedAt: Date;
    }>;
    update(slug: string, dto: UpdateContentDto, req: RequestWithUser): Promise<{
        id: number;
        title: unknown;
        slug: unknown;
        body: {};
        status: string;
        publishedAt: Date | null | undefined;
        author: {
            id: number;
            email: string;
            name?: string;
        } | undefined;
        categories: {};
        tags: {};
        createdAt: Date;
        updatedAt: Date;
    }>;
    remove(slug: string, req: RequestWithUser): Promise<{
        success: boolean;
    }>;
}
