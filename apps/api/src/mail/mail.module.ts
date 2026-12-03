import {
  Global,
  Injectable,
  Logger,
  Module,
  ServiceUnavailableException,
} from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';
import { type AppConfig, loadAppConfig } from '../config/env.config';

export interface SendVerificationEmailPayload {
  to: string;
  fullName: string;
  verificationUrl: string;
  code: string;
  expiresMinutes: number;
}

export interface SendPasswordResetEmailPayload {
  to: string;
  fullName: string;
  resetUrl: string;
  code: string;
  expiresMinutes: number;
}

export interface MailConfigStatus {
  configured: boolean;
  reason?: string;
  hostConfigured: boolean;
  authConfigured: boolean;
}

function isLoopbackHost(host: string): boolean {
  const normalized = host.trim().toLowerCase();
  return normalized === 'localhost' || normalized === '127.0.0.1' || normalized === '::1';
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly config: AppConfig = loadAppConfig();
  private readonly transporter: Transporter | null;
  private readonly configReason: string | null;

  constructor() {
    const validationError = this.validateMailConfig(this.config);
    if (validationError) {
      this.configReason = validationError;
      this.transporter = null;
      this.logger.warn(`SMTP mail transport is not active: ${validationError}`);
      return;
    }

    const useSecure = this.config.mailSmtpSecure || this.config.mailSmtpPort === 465;
    const hasAuth = Boolean(this.config.mailSmtpUser || this.config.mailSmtpPass);

    this.configReason = null;
    this.transporter = nodemailer.createTransport({
      host: this.config.mailSmtpHost,
      port: this.config.mailSmtpPort,
      secure: useSecure,
      requireTLS: !useSecure && !isLoopbackHost(this.config.mailSmtpHost),
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
      auth: hasAuth
        ? {
            user: this.config.mailSmtpUser,
            pass: this.config.mailSmtpPass,
          }
        : undefined,
    });
  }

  getConfigurationStatus(): MailConfigStatus {
    return {
      configured: Boolean(this.transporter),
      ...(this.configReason ? { reason: this.configReason } : {}),
      hostConfigured: Boolean(this.config.mailSmtpHost),
      authConfigured: Boolean(this.config.mailSmtpUser && this.config.mailSmtpPass),
    };
  }

  ensureConfigured(): void {
    if (!this.transporter) {
      throw new ServiceUnavailableException({
        code: 'EMAIL_PROVIDER_NOT_CONFIGURED',
        message:
          'Email delivery is not configured on this server yet. Please configure real SMTP credentials (MAIL_SMTP_HOST, MAIL_SMTP_USER, MAIL_SMTP_PASS, and MAIL_FROM) before requesting verification emails.',
      });
    }
  }

  async verifyConnection(): Promise<{ configured: boolean; reachable: boolean; errorCode?: string }> {
    if (!this.transporter) {
      return { configured: false, reachable: false, errorCode: 'EMAIL_PROVIDER_NOT_CONFIGURED' };
    }

    try {
      await this.transporter.verify();
      return { configured: true, reachable: true };
    } catch (error) {
      const errorCode = this.extractSafeSmtpErrorCode(error);
      this.logger.error(`SMTP connection verification failed (code=${errorCode}).`);
      return { configured: true, reachable: false, errorCode };
    }
  }

  async sendVerificationEmail(payload: SendVerificationEmailPayload): Promise<void> {
    const subject = 'Verify your AIZDIGI account email';
    const text = [
      `Hello ${payload.fullName},`,
      '',
      'Please verify your AIZDIGI email address to activate your account.',
      `Confirmation code: ${payload.code}`,
      `Verification link: ${payload.verificationUrl}`,
      '',
      `This code and link expire in ${payload.expiresMinutes} minutes and can only be used once.`,
    ].join('\n');

    const safeName = escapeHtml(payload.fullName);
    const safeCode = escapeHtml(payload.code);
    const safeUrl = escapeHtml(payload.verificationUrl);
    const html = [
      `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#0f172a;line-height:1.6;">`,
      `<h2 style="margin:0 0 12px;color:#0f172a;">Verify your AIZDIGI email</h2>`,
      `<p>Hello ${safeName},</p>`,
      `<p>Please enter this confirmation code in AIZDIGI to activate your account:</p>`,
      `<p style="font-size:24px;font-weight:700;letter-spacing:6px;padding:12px 16px;background:#f1f5f9;border-radius:8px;display:inline-block;margin:8px 0;">${safeCode}</p>`,
      `<p>Or verify directly using this secure link:</p>`,
      `<p><a href="${safeUrl}" style="display:inline-block;padding:10px 18px;background:#2563eb;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:600;">Verify email address</a></p>`,
      `<p style="font-size:13px;color:#475569;">This code and link expire in ${payload.expiresMinutes} minutes and can only be used once.</p>`,
      `</div>`,
    ].join('');

    await this.deliver({
      kind: 'verification',
      to: payload.to,
      subject,
      text,
      html,
    });
  }

  async sendPasswordResetEmail(payload: SendPasswordResetEmailPayload): Promise<void> {
    const subject = 'Reset your AIZDIGI password';
    const text = [
      `Hello ${payload.fullName},`,
      '',
      'We received a request to reset your AIZDIGI password.',
      `Reset code: ${payload.code}`,
      `Reset link: ${payload.resetUrl}`,
      '',
      `This link expires in ${payload.expiresMinutes} minutes and can only be used once. If you did not request a reset, you can safely ignore this message.`,
    ].join('\n');

    const safeName = escapeHtml(payload.fullName);
    const safeCode = escapeHtml(payload.code);
    const safeUrl = escapeHtml(payload.resetUrl);
    const html = [
      `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#0f172a;line-height:1.6;">`,
      `<h2 style="margin:0 0 12px;color:#0f172a;">Reset your AIZDIGI password</h2>`,
      `<p>Hello ${safeName},</p>`,
      `<p>Use this confirmation code to complete your password reset:</p>`,
      `<p style="font-size:24px;font-weight:700;letter-spacing:6px;padding:12px 16px;background:#f1f5f9;border-radius:8px;display:inline-block;margin:8px 0;">${safeCode}</p>`,
      `<p>Or open your secure reset link:</p>`,
      `<p><a href="${safeUrl}" style="display:inline-block;padding:10px 18px;background:#2563eb;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:600;">Reset password</a></p>`,
      `<p style="font-size:13px;color:#475569;">This code and link expire in ${payload.expiresMinutes} minutes and can only be used once.</p>`,
      `</div>`,
    ].join('');

    await this.deliver({
      kind: 'password_reset',
      to: payload.to,
      subject,
      text,
      html,
    });
  }

  private async deliver(input: {
    kind: 'verification' | 'password_reset';
    to: string;
    subject: string;
    text: string;
    html: string;
  }): Promise<void> {
    this.ensureConfigured();
    if (!this.transporter) {
      return;
    }

    try {
      const info = await this.transporter.sendMail({
        from: this.config.mailFrom,
        to: input.to,
        subject: input.subject,
        text: input.text,
        html: input.html,
      });

      const accepted = Array.isArray(info?.accepted) ? info.accepted.length : 1;
      const rejected = Array.isArray(info?.rejected) ? info.rejected.length : 0;
      if (accepted === 0 && rejected > 0) {
        throw Object.assign(new Error('Recipient rejected by SMTP provider.'), {
          code: 'SMTP_RECIPIENT_REJECTED',
        });
      }

      this.logger.log(
        `Delivered ${input.kind} email via SMTP (${this.config.mailSmtpHost}:${this.config.mailSmtpPort}, accepted=${accepted}).`
      );
    } catch (error) {
      const errorCode = this.extractSafeSmtpErrorCode(error);
      this.logger.error(
        `Failed to deliver ${input.kind} email via SMTP (${this.config.mailSmtpHost}:${this.config.mailSmtpPort}, code=${errorCode}).`
      );
      throw new ServiceUnavailableException({
        code: 'EMAIL_DELIVERY_FAILED',
        message:
          'We could not send the verification email through our mail provider right now. Please try again shortly or verify SMTP mail settings.',
      });
    }
  }

  private validateMailConfig(config: AppConfig): string | null {
    if (!config.mailSmtpHost) {
      return 'MAIL_SMTP_HOST is missing or empty.';
    }
    if (!Number.isInteger(config.mailSmtpPort) || config.mailSmtpPort < 1 || config.mailSmtpPort > 65535) {
      return 'MAIL_SMTP_PORT must be a valid port between 1 and 65535.';
    }
    if (!config.mailFrom) {
      return 'MAIL_FROM is missing or empty.';
    }

    const hasUser = Boolean(config.mailSmtpUser);
    const hasPass = Boolean(config.mailSmtpPass);
    if (hasUser !== hasPass) {
      return 'Both MAIL_SMTP_USER and MAIL_SMTP_PASS must be set together.';
    }
    if (!isLoopbackHost(config.mailSmtpHost) && (!hasUser || !hasPass)) {
      return 'MAIL_SMTP_USER and MAIL_SMTP_PASS are required for external SMTP hosts.';
    }

    return null;
  }

  private extractSafeSmtpErrorCode(error: unknown): string {
    if (!error || typeof error !== 'object') {
      return 'UNKNOWN_ERROR';
    }
    const err = error as { code?: unknown; responseCode?: unknown; command?: unknown };
    const parts: string[] = [];
    if (typeof err.code === 'string' && err.code) {
      parts.push(err.code);
    }
    if (typeof err.responseCode === 'number') {
      parts.push(String(err.responseCode));
    }
    if (typeof err.command === 'string' && err.command) {
      parts.push(err.command);
    }
    return parts.length > 0 ? parts.join(':') : 'SMTP_ERROR';
  }
}

@Global()
@Module({
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
