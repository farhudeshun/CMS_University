import { Role } from '../common/decorators/roles.decorator';
import { RefreshToken } from '../auth/refresh-token.entity';
export declare class User {
    id: number;
    email: string;
    name?: string;
    passwordHash: string;
    role: Role;
    isActive: boolean;
    refreshTokens: RefreshToken[];
    createdAt: Date;
    updatedAt: Date;
}
