import { Role } from '../common/decorators/roles.decorator';
import type { RequestWithUser } from '../common/types/auth-user';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';
export declare class UsersController {
    private readonly usersService;
    constructor(usersService: UsersService);
    me(req: RequestWithUser): Promise<{
        id: number;
        email: string;
        name: string | undefined;
        role: Role;
        isActive: boolean;
        createdAt: Date;
    }>;
    updateMe(req: RequestWithUser, dto: UpdateProfileDto): Promise<{
        id: number;
        email: string;
        name: string | undefined;
        role: Role;
        isActive: boolean;
        createdAt: Date;
    }>;
    findAll(page?: string, limit?: string): Promise<{
        items: {
            id: number;
            email: string;
            name: string | undefined;
            role: Role;
            isActive: boolean;
            createdAt: Date;
        }[];
        meta: {
            total: number;
            page: number;
            limit: number;
            pages: number;
        };
    }>;
    create(dto: CreateUserDto): Promise<{
        id: number;
        email: string;
        name: string | undefined;
        role: Role;
        isActive: boolean;
        createdAt: Date;
    }>;
    findOne(id: number): Promise<{
        id: number;
        email: string;
        name: string | undefined;
        role: Role;
        isActive: boolean;
        createdAt: Date;
    }>;
    update(id: number, dto: UpdateUserDto): Promise<{
        id: number;
        email: string;
        name: string | undefined;
        role: Role;
        isActive: boolean;
        createdAt: Date;
    }>;
    remove(id: number): Promise<{
        success: boolean;
    }>;
    private sanitize;
}
