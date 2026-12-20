import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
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
  user: { id: number; email: string; name?: string; role: Role };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
  ) {}

  async register(dto: {
    email: string;
    password: string;
    name?: string;
  }): Promise<AuthResponse> {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.usersService.create({
      email: dto.email,
      passwordHash,
      name: dto.name,
    });

    return this.issueTokens(user.id, user.email, user.role, user.name);
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const user = await this.usersService.findByEmail(dto.email);
    if (
      !user ||
      !user.isActive ||
      !(await bcrypt.compare(dto.password, user.passwordHash))
    ) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.issueTokens(user.id, user.email, user.role, user.name);
  }

  /**
   * Rotates a refresh token: the presented token is revoked and a new
   * access + refresh pair is issued. Reuse of a revoked token is treated
   * as theft and revokes every outstanding token for that user.
   */
  async refresh(dto: RefreshTokenDto): Promise<AuthResponse> {
    const tokenHash = this.hashToken(dto.refreshToken);
    const stored = await this.refreshTokenRepository.findOne({
      where: { tokenHash },
      relations: { user: true },
    });

    if (!stored) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (stored.revoked) {
      // Token reuse — assume compromise, kill all sessions for this user.
      await this.refreshTokenRepository.update(
        { userId: stored.userId, revoked: false },
        { revoked: true },
      );
      throw new UnauthorizedException('Refresh token reuse detected');
    }

    if (stored.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Refresh token expired');
    }

    stored.revoked = true;
    await this.refreshTokenRepository.save(stored);

    const { user } = stored;
    return this.issueTokens(user.id, user.email, user.role, user.name);
  }

  async logout(dto: RefreshTokenDto): Promise<{ success: true }> {
    const tokenHash = this.hashToken(dto.refreshToken);
    await this.refreshTokenRepository.update({ tokenHash }, { revoked: true });
    return { success: true };
  }

  async me(userId: number) {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException();
    }
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      createdAt: user.createdAt,
    };
  }

  private async issueTokens(
    id: number,
    email: string,
    role: Role,
    name?: string,
  ): Promise<AuthResponse> {
    const accessToken = this.jwtService.sign({ sub: id, email, role });

    const refreshToken = randomBytes(48).toString('hex');
    const days = this.configService.get<number>('jwt.refreshExpiresInDays', 7);
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

    await this.refreshTokenRepository.save({
      tokenHash: this.hashToken(refreshToken),
      userId: id,
      expiresAt,
    });

    return {
      accessToken,
      refreshToken,
      user: { id, email, name, role },
    };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
