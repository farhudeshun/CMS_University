import { AuthUser } from '../common/types/auth-user';
import { EntriesService } from '../entries/entries.service';
import { CreateContentDto } from './dto/create-content.dto';
import { QueryContentDto } from './dto/query-content.dto';
import { UpdateContentDto } from './dto/update-content.dto';
export interface Paginated<T> {
    items: T[];
    meta: {
        total: number;
        page: number;
        limit: number;
        pages: number;
    };
}
export declare class ContentService {
    private readonly entriesService;
    constructor(entriesService: EntriesService);
    findAll(query: QueryContentDto, options?: {
        publicOnly?: boolean;
        user?: AuthUser;
    }): Promise<{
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
    findBySlug(slug: string, options?: {
        publicOnly?: boolean;
        user?: AuthUser;
    }): Promise<{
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
    create(dto: CreateContentDto, user: AuthUser): Promise<{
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
    update(slug: string, dto: UpdateContentDto, user: AuthUser): Promise<{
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
    remove(slug: string, user: AuthUser): Promise<void>;
    private toLegacy;
}
