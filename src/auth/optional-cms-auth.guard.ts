import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { AuthUser } from '../common/types/auth-user';
import { ApiTokensService } from './api-tokens.service';
import { CmsAuthGuard } from './cms-auth.guard';

@Injectable()
export class OptionalCmsAuthGuard extends CmsAuthGuard implements CanActivate {
  constructor(
    jwtService: JwtService,
    usersService: UsersService,
    apiTokensService: ApiTokensService,
  ) {
    super(jwtService, usersService, apiTokensService);
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      user?: AuthUser;
      headers: Record<string, string | string[] | undefined>;
    }>();
    try {
      const user = await this.resolveUser(request);
      if (user) request.user = user;
    } catch {
      // Public routes stay accessible when credentials are absent or invalid.
    }
    return true;
  }
}
