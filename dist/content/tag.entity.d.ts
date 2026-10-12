import { Content } from './content.entity';
export declare class Tag {
    id: number;
    name: string;
    slug: string;
    content: Content[];
    createdAt: Date;
    updatedAt: Date;
}
