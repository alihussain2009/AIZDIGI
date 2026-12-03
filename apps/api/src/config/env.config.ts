import path from 'node:path';

export interface AppConfig {
  nodeEnv: string;
  isProduction: boolean;
  port: number;
  appOrigin: string;
  publicAppUrl: string;
  databaseUrl: string;
  sessionSecret: string;
  sessionCookieName: string;
  csrfCookieName: string;
  sessionTtlHours: number;
  cookieSecure: boolean;
  storageRoot: string;
  mailFrom: string;
  mailSmtpHost: string;
  mailSmtpPort: number;
  mailSmtpSecure: boolean;
  mailSmtpUser: string;
  mailSmtpPass: string;
}

export function loadAppConfig(): AppConfig {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const isProduction = nodeEnv === 'production';

  const sessionSecret =
    process.env.SESSION_SECRET ||
    (isProduction ? '' : 'dev-session-secret-change-in-production-at-least-32-chars');

  if (isProduction && sessionSecret.length < 32) {
    throw new Error('SESSION_SECRET must be set to at least 32 characters in production.');
  }

  const databaseUrl = process.env.DATABASE_URL || '';
  if (isProduction && !databaseUrl) {
    throw new Error('DATABASE_URL must be configured in production.');
  }

  const port = Number(process.env.PORT || 4000);
  const sessionTtlHours = Number(process.env.SESSION_TTL_HOURS || 168);

  return {
    nodeEnv,
    isProduction,
    port: Number.isFinite(port) && port > 0 ? port : 4000,
    appOrigin: process.env.FRONTEND_ORIGIN || process.env.APP_ORIGIN || 'http://localhost:5173',
    publicAppUrl:
      process.env.PUBLIC_APP_URL ||
      process.env.FRONTEND_ORIGIN ||
      process.env.APP_ORIGIN ||
      'http://localhost:5173',
    databaseUrl,
    sessionSecret,
    sessionCookieName: process.env.SESSION_COOKIE_NAME || 'aizdigi_sid',
    csrfCookieName: process.env.CSRF_COOKIE_NAME || 'aizdigi_csrf',
    sessionTtlHours: Number.isFinite(sessionTtlHours) && sessionTtlHours > 0 ? sessionTtlHours : 168,
    cookieSecure: process.env.COOKIE_SECURE === 'true' || isProduction,
    storageRoot:
      process.env.STORAGE_ROOT || path.resolve(process.cwd(), 'storage', 'private'),
    mailFrom: (process.env.MAIL_FROM || 'AIZDIGI <no-reply@aizdigi.local>').trim(),
    mailSmtpHost: (process.env.MAIL_SMTP_HOST || '').trim(),
    mailSmtpPort: Number(process.env.MAIL_SMTP_PORT || 587),
    mailSmtpSecure: process.env.MAIL_SMTP_SECURE === 'true',
    mailSmtpUser: (process.env.MAIL_SMTP_USER || '').trim(),
    mailSmtpPass: process.env.MAIL_SMTP_PASS || '',
  };
}
