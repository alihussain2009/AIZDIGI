import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { UserStatus } from '@prisma/client';
import { loadAppConfig } from '../config/env.config';
import { PrismaService } from '../prisma/prisma.service';
import { sha256Hex } from './crypto.util';
import type { RequestWithAuth } from './decorators';

@Injectable()
export class SessionAuthGuard implements CanActivate {
  private readonly config = loadAppConfig();

  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RequestWithAuth>();
    const rawToken = req.cookies?.[this.config.sessionCookieName];

    if (!rawToken || typeof rawToken !== 'string') {
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Authentication required. Please log in to continue.',
      });
    }

    const tokenHash = sha256Hex(rawToken);
    const session = await this.prisma.session.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            fullName: true,
            role: true,
            status: true,
            emailVerifiedAt: true,
            lastLoginAt: true,
            createdAt: true,
          },
        },
      },
    });

    if (!session || session.revokedAt !== null || session.expiresAt <= new Date()) {
      throw new UnauthorizedException({
        code: 'SESSION_EXPIRED',
        message: 'Your session is invalid or has expired. Please log in again.',
      });
    }

    if (session.user.status === UserStatus.SUSPENDED) {
      throw new ForbiddenException({
        code: 'ACCOUNT_SUSPENDED',
        message: 'This account has been suspended. Please contact AIZDIGI support.',
      });
    }

    req.auth = {
      user: session.user,
      sessionId: session.id,
      csrfSecret: session.csrfSecret,
    };

    // Update lastSeenAt opportunistically at most once every 5 minutes
    const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
    if (session.lastSeenAt.getTime() < fiveMinutesAgo) {
      void this.prisma.session
        .update({
          where: { id: session.id },
          data: { lastSeenAt: new Date() },
        })
        .catch(() => undefined);
    }

    return true;
  }
}
