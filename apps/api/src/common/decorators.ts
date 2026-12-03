import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { UserRole, UserStatus } from '@prisma/client';
import type { Request } from 'express';

export const ROLES_KEY = 'aizdigi_roles';
export const SKIP_CSRF_KEY = 'aizdigi_skip_csrf';
export const RATE_LIMIT_KEY = 'aizdigi_rate_limit';

export interface SafeUserEntity {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  status: UserStatus;
  emailVerifiedAt: Date | null;
  lastLoginAt: Date | null;
  createdAt: Date;
}

export interface AuthSessionContext {
  user: SafeUserEntity;
  sessionId: string;
  csrfSecret: string;
}

export interface RequestWithAuth extends Request {
  requestId?: string;
  auth?: AuthSessionContext;
}

export type RateLimitScope = 'ip' | 'ip_role' | 'ip_email' | 'user';

export interface RateLimitOptions {
  max: number;
  windowMs: number;
  keyPrefix: string;
  scope?: RateLimitScope;
  globalIpMax?: number;
}

export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
export const SkipCsrf = () => SetMetadata(SKIP_CSRF_KEY, true);
export const RateLimit = (options: RateLimitOptions) => SetMetadata(RATE_LIMIT_KEY, options);

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): SafeUserEntity | undefined => {
    const req = ctx.switchToHttp().getRequest<RequestWithAuth>();
    return req.auth?.user;
  }
);

export const CurrentAuth = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthSessionContext | undefined => {
    const req = ctx.switchToHttp().getRequest<RequestWithAuth>();
    return req.auth;
  }
);
