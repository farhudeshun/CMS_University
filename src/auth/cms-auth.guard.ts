import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { AuthUser } from '../common/types/auth-user';
import { AccessTokenPayload } from './auth.service';
import { ApiTokensService } from './api-tokens.service';

@Injectable()
export class CmsAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
    private readonly apiTokensService: ApiTokensService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      user?: AuthUser;
      headers: Record<string, string | string[] | undefined>;
    }>();
    const user = await this.resolveUser(request);
    if (!user) {
      throw new UnauthorizedException();
    }
    request.user = user;
    return true;
  }

  protected async resolveUser(request: {
    headers: Record<string, string | string[] | undefined>;
  }) {
    const apiKey = this.extractApiKey(request);
    if (apiKey) {
      return this.apiTokensService.authenticate(apiKey);
    }

    const bearer = this.extractBearer(request);
    if (!bearer) return null;
    if (bearer.startsWith('cms_')) {
      return this.apiTokensService.authenticate(bearer);
    }

    try {
      const payload =
        await this.jwtService.verifyAsync<AccessTokenPayload>(bearer);
      const user = await this.usersService.findById(payload.sub);
      if (!user || !user.isActive) return null;
      return {
        id: user.id,
        email: user.email,
        role: user.role,
        tokenKind: 'jwt' as const,
      };
    } catch {
      return null;
    }
  }

  private extractBearer(request: {
    headers: Record<string, string | string[] | undefined>;
  }): string | null {
    const header = request.headers.authorization;
    if (!header || Array.isArray(header)) return null;
    const [scheme, token] = header.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) return null;
    return token;
  }

  private extractApiKey(request: {
    headers: Record<string, string | string[] | undefined>;
  }): string | null {
    const header = request.headers['x-api-key'];
    if (!header || Array.isArray(header)) return null;
    return header;
  }
}
