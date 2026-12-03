import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import type { Response } from 'express';
import { BusinessesService } from '../businesses/businesses.service';
import { CsrfGuard } from '../common/csrf.guard';
import {
  CurrentAuth,
  RateLimit,
  SkipCsrf,
  type AuthSessionContext,
  type RequestWithAuth,
} from '../common/decorators';
import { RateLimitGuard } from '../common/rate-limit.guard';
import { SessionAuthGuard } from '../common/session-auth.guard';
import { loadAppConfig } from '../config/env.config';
import { AuthService, serializeUser } from './auth.service';
import {
  AcceptInviteDto,
  CloseAccountDto,
  ForgotPasswordDto,
  LoginDto,
  NotificationPrefsDto,
  RegisterDto,
  ResetPasswordDto,
  UpdateAccountDto,
} from './dto/auth.dto';

@Controller('auth')
@UseGuards(RateLimitGuard)
export class AuthController {
  private readonly config = loadAppConfig();

  constructor(
    private readonly authService: AuthService,
    private readonly businessesService: BusinessesService
  ) {}

  @Post('register')
  @SkipCsrf()
  @RateLimit({
    max: 15,
    windowMs: 15 * 60 * 1000,
    keyPrefix: 'auth_register',
    scope: 'ip_role',
    globalIpMax: 60,
  })
  async register(
    @Body() dto: RegisterDto,
    @Req() req: RequestWithAuth,
    @Res({ passthrough: true }) res: Response
  ) {
    const result = await this.authService.register(dto, this.extractMeta(req));
    this.attachSessionCookies(res, result.rawSessionToken, result.csrfSecret, result.expiresAt);
    const business =
      result.user.role === 'business'
        ? await this.businessesService.getOrCreateForOwner(result.user.id)
        : null;

    return {
      user: {
        ...result.user,
        ...(business?.name ? { businessName: business.name } : {}),
      },
      csrfToken: result.csrfSecret,
      business,
      message: 'Account created successfully.',
    };
  }

  @Post('login')
  @SkipCsrf()
  @HttpCode(HttpStatus.OK)
  @RateLimit({
    max: 12,
    windowMs: 15 * 60 * 1000,
    keyPrefix: 'auth_login',
    scope: 'ip_email',
    globalIpMax: 60,
  })
  async login(
    @Body() dto: LoginDto,
    @Req() req: RequestWithAuth,
    @Res({ passthrough: true }) res: Response
  ) {
    const result = await this.authService.login(dto, this.extractMeta(req));
    this.attachSessionCookies(res, result.rawSessionToken, result.csrfSecret, result.expiresAt);
    const business =
      result.user.role === 'business'
        ? await this.businessesService.getOrCreateForOwner(result.user.id)
        : null;

    return {
      user: {
        ...result.user,
        ...(business?.name ? { businessName: business.name } : {}),
      },
      csrfToken: result.csrfSecret,
      business,
    };
  }

  @Post('logout')
  @UseGuards(SessionAuthGuard, CsrfGuard)
  @HttpCode(HttpStatus.OK)
  async logout(
    @CurrentAuth() auth: AuthSessionContext,
    @Req() req: RequestWithAuth,
    @Res({ passthrough: true }) res: Response
  ) {
    await this.authService.logout(auth.sessionId, auth.user.id, this.extractMeta(req));
    this.clearSessionCookies(res);
    return { message: 'Signed out successfully.' };
  }

  @Get('me')
  @UseGuards(SessionAuthGuard)
  async me(
    @CurrentAuth() auth: AuthSessionContext,
    @Res({ passthrough: true }) res: Response
  ) {
    // Re-sync CSRF cookie on session restore so browser tab reloads keep valid CSRF state
    res.cookie(this.config.csrfCookieName, auth.csrfSecret, {
      httpOnly: false,
      sameSite: 'lax',
      secure: this.config.cookieSecure,
      path: '/',
    });

    const business =
      auth.user.role === UserRole.BUSINESS
        ? await this.businessesService.getOrCreateForOwner(auth.user.id)
        : null;

    return {
      user: serializeUser(auth.user, business?.name || undefined),
      csrfToken: auth.csrfSecret,
      business,
    };
  }

  @Patch('me')
  @UseGuards(SessionAuthGuard, CsrfGuard)
  async updateMe(
    @CurrentAuth() auth: AuthSessionContext,
    @Body() dto: UpdateAccountDto,
    @Req() req: RequestWithAuth
  ) {
    return this.authService.updateAccount(
      auth.user.id,
      auth.sessionId,
      dto,
      this.extractMeta(req)
    );
  }

  @Get('me/preferences')
  @UseGuards(SessionAuthGuard)
  async getMyPrefs(@CurrentAuth() auth: AuthSessionContext) {
    const preferences = await this.authService.getNotificationPreferences(auth.user.id);
    return { preferences };
  }

  @Patch('me/preferences')
  @UseGuards(SessionAuthGuard, CsrfGuard)
  async updateMyPrefs(
    @CurrentAuth() auth: AuthSessionContext,
    @Body() dto: NotificationPrefsDto,
    @Req() req: RequestWithAuth
  ) {
    const preferences = await this.authService.updateNotificationPreferences(
      auth.user.id,
      dto,
      this.extractMeta(req)
    );
    return { preferences };
  }

  @Get('me/export')
  @UseGuards(SessionAuthGuard)
  async exportMyData(@CurrentAuth() auth: AuthSessionContext) {
    return this.authService.exportWorkspaceData(auth.user.id);
  }

  @Post('me/close')
  @UseGuards(SessionAuthGuard, CsrfGuard)
  @HttpCode(HttpStatus.OK)
  async closeMe(
    @CurrentAuth() auth: AuthSessionContext,
    @Body() dto: CloseAccountDto,
    @Req() req: RequestWithAuth,
    @Res({ passthrough: true }) res: Response
  ) {
    const result = await this.authService.closeMyAccount(
      auth.user,
      dto.confirmation,
      this.extractMeta(req)
    );
    this.clearSessionCookies(res);
    return result;
  }

  @Post('forgot-password')
  @SkipCsrf()
  @HttpCode(HttpStatus.OK)
  @RateLimit({
    max: 6,
    windowMs: 15 * 60 * 1000,
    keyPrefix: 'auth_forgot',
    scope: 'ip_email',
    globalIpMax: 30,
  })
  async forgotPassword(@Body() dto: ForgotPasswordDto, @Req() req: RequestWithAuth) {
    return this.authService.forgotPassword(dto, this.extractMeta(req));
  }

  @Post('reset-password')
  @SkipCsrf()
  @HttpCode(HttpStatus.OK)
  @RateLimit({
    max: 10,
    windowMs: 15 * 60 * 1000,
    keyPrefix: 'auth_reset',
    scope: 'ip_email',
    globalIpMax: 40,
  })
  async resetPassword(
    @Body() dto: ResetPasswordDto,
    @Req() req: RequestWithAuth,
    @Res({ passthrough: true }) res: Response
  ) {
    const result = await this.authService.resetPassword(dto, this.extractMeta(req));
    this.clearSessionCookies(res);
    return result;
  }

  @Post('accept-invite')
  @SkipCsrf()
  @HttpCode(HttpStatus.OK)
  @RateLimit({ max: 10, windowMs: 15 * 60 * 1000, keyPrefix: 'auth_invite' })
  async acceptInvite(
    @Body() dto: AcceptInviteDto,
    @Req() req: RequestWithAuth,
    @Res({ passthrough: true }) res: Response
  ) {
    const result = await this.authService.acceptStaffInvite(dto, this.extractMeta(req));
    this.attachSessionCookies(res, result.rawSessionToken, result.csrfSecret, result.expiresAt);
    return {
      user: result.user,
      csrfToken: result.csrfSecret,
      business: null,
    };
  }

  private attachSessionCookies(
    res: Response,
    rawSessionToken: string,
    csrfSecret: string,
    expiresAt: Date
  ): void {
    res.cookie(this.config.sessionCookieName, rawSessionToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.config.cookieSecure,
      expires: expiresAt,
      path: '/',
    });

    res.cookie(this.config.csrfCookieName, csrfSecret, {
      httpOnly: false,
      sameSite: 'lax',
      secure: this.config.cookieSecure,
      expires: expiresAt,
      path: '/',
    });
  }

  private clearSessionCookies(res: Response): void {
    res.clearCookie(this.config.sessionCookieName, {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.config.cookieSecure,
      path: '/',
    });
    res.clearCookie(this.config.csrfCookieName, {
      httpOnly: false,
      sameSite: 'lax',
      secure: this.config.cookieSecure,
      path: '/',
    });
  }

  private extractMeta(req: RequestWithAuth) {
    const forwarded = req.header('x-forwarded-for');
    const ipAddress = forwarded ? forwarded.split(',')[0].trim() : req.ip;
    return {
      ipAddress: ipAddress || null,
      userAgent: req.header('user-agent') || null,
      requestId: req.requestId || null,
    };
  }
}
