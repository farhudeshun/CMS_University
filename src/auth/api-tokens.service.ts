import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../common/decorators/roles.decorator';
import { randomToken, sha256 } from '../common/crypto';
import { AuthUser } from '../common/types/auth-user';
import { ApiToken, ApiTokenScope } from './api-token.entity';

@Injectable()
export class ApiTokensService {
  constructor(
    @InjectRepository(ApiToken)
    private readonly tokenRepository: Repository<ApiToken>,
  ) {}

  async list() {
    const tokens = await this.tokenRepository.find({
      order: { createdAt: 'DESC' },
    });
    return tokens.map((token) => this.sanitize(token));
  }

  async create(input: {
    name: string;
    role?: Role;
    scopes?: ApiTokenScope[];
    expiresAt?: string;
    createdById?: number;
  }) {
    const raw = `cms_${randomToken(24)}`;
    const saved = await this.tokenRepository.save(
      this.tokenRepository.create({
        name: input.name,
        prefix: raw.slice(0, 12),
        tokenHash: sha256(raw),
        role: input.role ?? Role.EDITOR,
        scopes: input.scopes ?? [ApiTokenScope.MANAGEMENT],
        createdById: input.createdById,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      }),
    );
    return { ...this.sanitize(saved), token: raw };
  }

  async revoke(id: number): Promise<void> {
    const token = await this.tokenRepository.findOne({ where: { id } });
    if (!token) throw new NotFoundException(`API token #${id} not found`);
    token.revoked = true;
    await this.tokenRepository.save(token);
  }

  async authenticate(raw: string): Promise<AuthUser> {
    const token = await this.tokenRepository.findOne({
      where: { tokenHash: sha256(raw) },
    });
    if (!token || token.revoked) {
      throw new UnauthorizedException('Invalid API token');
    }
    if (token.expiresAt && token.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('API token expired');
    }
    token.lastUsedAt = new Date();
    await this.tokenRepository.save(token);
    return {
      id: token.createdById ?? 0,
      email: `token:${token.prefix}`,
      role: token.role,
      tokenKind: 'api',
      scopes: token.scopes,
    };
  }

  private sanitize(token: ApiToken) {
    return {
      id: token.id,
      name: token.name,
      prefix: token.prefix,
      role: token.role,
      scopes: token.scopes,
      expiresAt: token.expiresAt,
      lastUsedAt: token.lastUsedAt,
      revoked: token.revoked,
      createdAt: token.createdAt,
    };
  }
}
