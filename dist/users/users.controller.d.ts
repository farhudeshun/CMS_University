import { Role } from '../common/decorators/roles.decorator';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';
interface RequestWithUser {
    user: {
        id: number;
        email: string;
        role: Role;
    };
}
export declare class UsersController {
    private readonly usersService;
    constructor(usersService: UsersService);
    me(req: RequestWithUser): Promise<{
        id: number;
        email: string;
        name: string | undefined;
        role: Role;
        createdAt: Date;
    }>;
    updateMe(req: RequestWithUser, dto: UpdateProfileDto): Promise<{
        id: number;
        email: string;
        name: string | undefined;
        role: Role;
        createdAt: Date;
    }>;
    findAll(page?: string, limit?: string): Promise<{
        items: {
            id: number;
            email: string;
            name: string | undefined;
            role: Role;
            createdAt: Date;
        }[];
        meta: {
            total: number;
            page: number;
            limit: number;
            pages: number;
        };
    }>;
    findOne(id: number): Promise<{
        id: number;
        email: string;
        name: string | undefined;
        role: Role;
        createdAt: Date;
    }>;
    update(id: number, dto: UpdateUserDto): Promise<{
        id: number;
        email: string;
        name: string | undefined;
        role: Role;
        createdAt: Date;
    }>;
    remove(id: number): Promise<{
        success: boolean;
    }>;
    private sanitize;
}
export {};
