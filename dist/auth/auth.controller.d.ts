import { SettingsService } from '../settings/settings.service';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterDto } from './dto/register.dto';
interface RequestWithUser {
    user: {
        id: number;
        email: string;
        role: string;
    };
}
export declare class AuthController {
    private readonly authService;
    private readonly settingsService;
    constructor(authService: AuthService, settingsService: SettingsService);
    register(dto: RegisterDto): Promise<import("./auth.service").AuthResponse>;
    login(dto: LoginDto): Promise<import("./auth.service").AuthResponse>;
    refresh(dto: RefreshTokenDto): Promise<import("./auth.service").AuthResponse>;
    logout(dto: RefreshTokenDto): Promise<{
        success: true;
    }>;
    me(req: RequestWithUser): Promise<{
        id: number;
        email: string;
        name: string | undefined;
        role: import("../common/decorators/roles.decorator").Role;
        createdAt: Date;
    }>;
}
export {};
