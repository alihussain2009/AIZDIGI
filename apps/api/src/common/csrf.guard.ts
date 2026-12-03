import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { loadAppConfig } from '../config/env.config';
import { timingSafeEqualStr } from './crypto.util';
import { SKIP_CSRF_KEY, type RequestWithAuth } from './decorators';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Enforces CSRF validation for cookie-authenticated mutations.
 * Verifies X-CSRF-Token matches both the CSRF cookie and the active session's csrfSecret.
 */
@Injectable()
export class CsrfGuard implements CanActivate {
  private readonly config = loadAppConfig();

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const skipCsrf = this.reflector.getAllAndOverride<boolean>(SKIP_CSRF_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skipCsrf) {
      return true;
    }

    const req = context.switchToHttp().getRequest<RequestWithAuth>();
    if (SAFE_METHODS.has(req.method.toUpperCase())) {
      return true;
    }

    const headerToken = req.header('x-csrf-token');
    const cookieToken = req.cookies?.[this.config.csrfCookieName];
    const expectedSecret = req.auth?.csrfSecret;

    if (!headerToken || typeof headerToken !== 'string') {
      throw new ForbiddenException({
        code: 'CSRF_TOKEN_MISSING',
        message: 'Security token missing. Please refresh the page and try again.',
      });
    }

    if (
      !expectedSecret ||
      !timingSafeEqualStr(headerToken, expectedSecret)
    ) {
      throw new ForbiddenException({
        code: 'CSRF_TOKEN_INVALID',
        message: 'Security token mismatch. Please refresh the page and try again.',
      });
    }

    if (
      typeof cookieToken !== 'string' ||
      cookieToken.length === 0 ||
      !timingSafeEqualStr(headerToken, cookieToken)
    ) {
      throw new ForbiddenException({
        code: 'CSRF_COOKIE_MISMATCH',
        message: 'Security token verification failed. Please refresh the page and try again.',
      });
    }

    return true;
  }
}
