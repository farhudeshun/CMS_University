import { FindOptionsWhere, Repository } from 'typeorm';
import { Role } from '../common/decorators/roles.decorator';
import { User } from './user.entity';
export declare class UsersService {
    private readonly usersRepository;
    constructor(usersRepository: Repository<User>);
    findByEmail(email: string): Promise<User | null>;
    findById(id: number): Promise<User | null>;
    findAll(page?: number, limit?: number): Promise<{
        items: User[];
        total: number;
    }>;
    findByIdOrFail(id: number): Promise<User>;
    create(data: Partial<User>): Promise<User>;
    update(id: number, data: Partial<User>): Promise<User>;
    updateRole(id: number, role: Role): Promise<User>;
    remove(id: number): Promise<void>;
    count(): Promise<number>;
    findWhere(where: FindOptionsWhere<User>): Promise<User | null>;
}
