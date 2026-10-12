import { User } from '../users/user.entity';
export declare class RefreshToken {
    id: number;
    tokenHash: string;
    user: User;
    userId: number;
    expiresAt: Date;
    revoked: boolean;
    createdAt: Date;
}
