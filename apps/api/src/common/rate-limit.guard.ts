import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Response } from 'express';
import { RATE_LIMIT_KEY, type RateLimitOptions, type RequestWithAuth } from './decorators';

interface Bucket {
  count: number;
  resetAt: number;
}

/**
 * Single-instance in-memory rate limiter for MVP endpoint protection.
 * Supports scoped buckets (`ip`, `ip_role`, `ip_email`, `user`) plus optional global IP cap
 * so unrelated Business and Freelancer accounts behind the same proxy/NAT do not starve each other.
 * NOTE: For multi-instance horizontal scaling in production, swap the backing store with Redis.
 */
@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, Bucket>();

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const options = this.reflector.getAllAndOverride<RateLimitOptions | undefined>(
      RATE_LIMIT_KEY,
      [context.getHandler(), context.getClass()]
    );
    if (!options) {
      return true;
    }

    const req = context.switchToHttp().getRequest<RequestWithAuth>();
    const res = context.switchToHttp().getResponse<Response>();

    const ip = this.extractClientIp(req);
    const now = Date.now();
    this.pruneExpired(now);

    const primaryKey = this.buildPrimaryKey(options, req, ip);
    const primaryCheck = this.consumeBucket(primaryKey, options.max, options.windowMs, now);
    if (!primaryCheck.allowed) {
      this.throwRateLimited(res, options.max, primaryCheck.retryAfterSeconds);
    }

    if (options.globalIpMax && options.globalIpMax > 0 && options.scope && options.scope !== 'ip') {
      const globalKey = `${options.keyPrefix}:ip_cap:${ip}`;
      const globalCheck = this.consumeBucket(globalKey, options.globalIpMax, options.windowMs, now);
      if (!globalCheck.allowed) {
        this.throwRateLimited(res, options.globalIpMax, globalCheck.retryAfterSeconds);
      }
    }

    res.setHeader('X-RateLimit-Limit', String(options.max));
    res.setHeader('X-RateLimit-Remaining', String(primaryCheck.remaining));
    return true;
  }

  clear(): void {
    this.buckets.clear();
  }

  private buildPrimaryKey(options: RateLimitOptions, req: RequestWithAuth, ip: string): string {
    const scope = options.scope || 'ip';
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;

    if (scope === 'ip_role') {
      const roleRaw = typeof body.role === 'string' ? body.role.trim().toLowerCase() : 'unknown';
      return `${options.keyPrefix}:${ip}:role:${roleRaw}`;
    }

    if (scope === 'ip_email') {
      const emailRaw =
        typeof body.email === 'string' && body.email.trim()
          ? body.email.trim().toLowerCase()
          : 'anonymous';
      return `${options.keyPrefix}:${ip}:email:${emailRaw}`;
    }

    if (scope === 'user' && req.auth?.user.id) {
      return `${options.keyPrefix}:user:${req.auth.user.id}`;
    }

    return `${options.keyPrefix}:${ip}`;
  }

  private consumeBucket(
    key: string,
    max: number,
    windowMs: number,
    now: number
  ): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
    const existing = this.buckets.get(key);
    if (!existing || existing.resetAt <= now) {
      this.buckets.set(key, { count: 1, resetAt: now + windowMs });
      return {
        allowed: true,
        remaining: Math.max(0, max - 1),
        retryAfterSeconds: Math.ceil(windowMs / 1000),
      };
    }

    if (existing.count >= max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      return { allowed: false, remaining: 0, retryAfterSeconds };
    }

    existing.count += 1;
    return {
      allowed: true,
      remaining: Math.max(0, max - existing.count),
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  private throwRateLimited(res: Response, limit: number, retryAfterSeconds: number): never {
    res.setHeader('Retry-After', String(retryAfterSeconds));
    res.setHeader('X-RateLimit-Limit', String(limit));
    res.setHeader('X-RateLimit-Remaining', '0');
    throw new HttpException(
      {
        code: 'RATE_LIMITED',
        message: `Too many requests. Please wait ${retryAfterSeconds} seconds and try again.`,
        details: { retryAfterSeconds },
      },
      HttpStatus.TOO_MANY_REQUESTS
    );
  }

  private extractClientIp(req: RequestWithAuth): string {
    const forwarded = req.header('x-forwarded-for');
    if (forwarded) {
      return forwarded.split(',')[0].trim() || 'unknown';
    }
    return req.ip || req.socket?.remoteAddress || 'unknown';
  }

  private pruneExpired(now: number): void {
    if (this.buckets.size < 2000) {
      return;
    }
    for (const [key, bucket] of this.buckets.entries()) {
      if (bucket.resetAt <= now) {
        this.buckets.delete(key);
      }
    }
  }
}
