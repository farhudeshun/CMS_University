import { Role } from '../decorators/roles.decorator';

export type TokenKind = 'jwt' | 'api';

export interface AuthUser {
  id: number;
  email: string;
  role: Role;
  tokenKind?: TokenKind;
  scopes?: string[];
}

export interface RequestWithUser {
  user?: AuthUser;
  ip?: string;
  headers: Record<string, string | string[] | undefined>;
}
