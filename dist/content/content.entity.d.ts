import { User } from '../users/user.entity';
import { Category } from './category.entity';
import { Tag } from './tag.entity';
export declare enum ContentStatus {
    DRAFT = "draft",
    PUBLISHED = "published"
}
export declare class Content {
    id: number;
    title: string;
    slug: string;
    body: string;
    status: ContentStatus;
    publishedAt?: Date;
    author?: User;
    authorId?: number;
    categories: Category[];
    tags: Tag[];
    createdAt: Date;
    updatedAt: Date;
}
