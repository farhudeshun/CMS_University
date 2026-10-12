import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import { Role } from '../common/decorators/roles.decorator';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RefreshToken } from './refresh-token.entity';
import { RefreshTokenDto } from './dto/refresh-token.dto';
export interface AccessTokenPayload {
    sub: number;
    email: string;
    role: Role;
}
export interface AuthResponse {
    accessToken: string;
    refreshToken: string;
    user: {
        id: number;
        email: string;
        name?: string;
        role: Role;
    };
}
export declare class AuthService {
    private readonly usersService;
    private readonly jwtService;
    private readonly configService;
    private readonly refreshTokenRepository;
    constructor(usersService: UsersService, jwtService: JwtService, configService: ConfigService, refreshTokenRepository: Repository<RefreshToken>);
    register(dto: {
        email: string;
        password: string;
        name?: string;
    }): Promise<AuthResponse>;
    login(dto: LoginDto): Promise<AuthResponse>;
    refresh(dto: RefreshTokenDto): Promise<AuthResponse>;
    logout(dto: RefreshTokenDto): Promise<{
        success: true;
    }>;
    me(userId: number): Promise<{
        id: number;
        email: string;
        name: string | undefined;
        role: Role;
        createdAt: Date;
    }>;
    private issueTokens;
    private hashToken;
}
