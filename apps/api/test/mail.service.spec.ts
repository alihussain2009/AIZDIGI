import { ServiceUnavailableException } from '@nestjs/common';
import nodemailer from 'nodemailer';
import { MailService } from '../src/mail/mail.module';

describe('MailService SMTP transport & honest failure handling', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    jest.restoreAllMocks();
    process.env = { ...originalEnv };
  });

  it('rejects unconfigured SMTP instead of silently succeeding or logging codes', async () => {
    process.env.NODE_ENV = 'development';
    process.env.MAIL_SMTP_HOST = '';
    process.env.MAIL_SMTP_USER = '';
    process.env.MAIL_SMTP_PASS = '';

    const loggerWarnSpy = jest.spyOn(MailService.prototype as any, 'validateMailConfig');
    const createTransportSpy = jest.spyOn(nodemailer, 'createTransport');

    const mail = new MailService();
    const status = mail.getConfigurationStatus();
    expect(status.configured).toBe(false);
    expect(status.hostConfigured).toBe(false);
    expect(createTransportSpy).not.toHaveBeenCalled();
    expect(loggerWarnSpy).toHaveBeenCalled();

    await expect(
      mail.sendVerificationEmail({
        to: 'freelancer@example.com',
        fullName: 'Ari Developer',
        verificationUrl: 'http://localhost:5173/verify-email?token=secret-token-xyz',
        code: '654321',
        expiresMinutes: 30,
      })
    ).rejects.toThrow(ServiceUnavailableException);

    try {
      await mail.sendVerificationEmail({
        to: 'freelancer@example.com',
        fullName: 'Ari Developer',
        verificationUrl: 'http://localhost:5173/verify-email?token=secret-token-xyz',
        code: '654321',
        expiresMinutes: 30,
      });
    } catch (err: any) {
      expect(err.getResponse()).toMatchObject({
        code: 'EMAIL_PROVIDER_NOT_CONFIGURED',
      });
    }
  });

  it('requires complete SMTP credentials for external hosts', () => {
    process.env.MAIL_SMTP_HOST = 'smtp.gmail.com';
    process.env.MAIL_SMTP_PORT = '587';
    process.env.MAIL_SMTP_SECURE = 'false';
    process.env.MAIL_SMTP_USER = 'sender@gmail.com';
    process.env.MAIL_SMTP_PASS = '';

    const mail = new MailService();
    expect(mail.getConfigurationStatus().configured).toBe(false);
    expect(() => mail.ensureConfigured()).toThrow(ServiceUnavailableException);
  });

  it('sends real SMTP emails cleanly via Nodemailer without logging verification codes or passwords', async () => {
    process.env.MAIL_FROM = 'AIZDIGI <no-reply@aizdigi.com>';
    process.env.MAIL_SMTP_HOST = 'smtp.example.com';
    process.env.MAIL_SMTP_PORT = '587';
    process.env.MAIL_SMTP_SECURE = 'false';
    process.env.MAIL_SMTP_USER = 'smtp-user';
    process.env.MAIL_SMTP_PASS = 'super-secret-smtp-password';

    const sendMailMock = jest.fn<Promise<any>, [Record<string, any>]>(async () => ({
      messageId: '<msg-123@aizdigi.com>',
      accepted: ['freelancer@example.com'],
      rejected: [],
    }));
    const verifyMock = jest.fn(async () => true);

    const createTransportSpy = jest
      .spyOn(nodemailer, 'createTransport')
      .mockReturnValue({
        sendMail: sendMailMock,
        verify: verifyMock,
      } as any);

    const mail = new MailService();
    const loggerSpy = jest.spyOn((mail as any).logger, 'log').mockImplementation(() => undefined);

    expect(createTransportSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        host: 'smtp.example.com',
        port: 587,
        secure: false,
        requireTLS: true,
        auth: {
          user: 'smtp-user',
          pass: 'super-secret-smtp-password',
        },
      })
    );

    const verified = await mail.verifyConnection();
    expect(verified).toEqual({ configured: true, reachable: true });

    await mail.sendVerificationEmail({
      to: 'freelancer@example.com',
      fullName: 'Ari <Developer>',
      verificationUrl: 'http://localhost:5173/verify-email?token=tok123456',
      code: '918273',
      expiresMinutes: 30,
    });

    expect(sendMailMock).toHaveBeenCalledTimes(1);
    const mailPayload = sendMailMock.mock.calls[0]?.[0] as Record<string, any>;
    expect(mailPayload.from).toBe('AIZDIGI <no-reply@aizdigi.com>');
    expect(mailPayload.to).toBe('freelancer@example.com');
    expect(mailPayload.text).toContain('918273');
    expect(mailPayload.html).toContain('Ari &lt;Developer&gt;');
    expect(mailPayload.html).toContain('918273');

    await mail.sendPasswordResetEmail({
      to: 'freelancer@example.com',
      fullName: 'Ari <Developer>',
      resetUrl: 'http://localhost:5173/reset-password?token=reset-tok-999',
      code: '445566',
      expiresMinutes: 30,
    });
    expect(sendMailMock).toHaveBeenCalledTimes(2);

    // Never log codes, tokens, or SMTP secrets
    const loggedMessages = loggerSpy.mock.calls.map((c) => String(c[0])).join('\n');
    expect(loggedMessages).not.toContain('918273');
    expect(loggedMessages).not.toContain('445566');
    expect(loggedMessages).not.toContain('tok123456');
    expect(loggedMessages).not.toContain('reset-tok-999');
    expect(loggedMessages).not.toContain('super-secret-smtp-password');
  });

  it('throws EMAIL_DELIVERY_FAILED and omits secrets when SMTP transport fails', async () => {
    process.env.MAIL_FROM = 'AIZDIGI <no-reply@aizdigi.com>';
    process.env.MAIL_SMTP_HOST = 'smtp.example.com';
    process.env.MAIL_SMTP_PORT = '587';
    process.env.MAIL_SMTP_SECURE = 'false';
    process.env.MAIL_SMTP_USER = 'smtp-user';
    process.env.MAIL_SMTP_PASS = 'super-secret-smtp-password';

    const sendMailMock = jest.fn(async () => {
      throw Object.assign(new Error('535 5.7.8 Username and Password not accepted'), {
        code: 'EAUTH',
        responseCode: 535,
        command: 'AUTH PLAIN',
      });
    });

    jest.spyOn(nodemailer, 'createTransport').mockReturnValue({
      sendMail: sendMailMock,
      verify: jest.fn(),
    } as any);

    const mail = new MailService();
    const errorLoggerSpy = jest.spyOn((mail as any).logger, 'error').mockImplementation(() => undefined);

    let caught: any;
    try {
      await mail.sendVerificationEmail({
        to: 'freelancer@example.com',
        fullName: 'Ari Developer',
        verificationUrl: 'http://localhost:5173/verify-email?token=tok123456',
        code: '918273',
        expiresMinutes: 30,
      });
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(ServiceUnavailableException);
    expect(caught.getResponse()).toMatchObject({
      code: 'EMAIL_DELIVERY_FAILED',
    });

    const loggedErrors = errorLoggerSpy.mock.calls.map((c) => String(c[0])).join('\n');
    expect(loggedErrors).toContain('EAUTH:535:AUTH PLAIN');
    expect(loggedErrors).not.toContain('super-secret-smtp-password');
    expect(loggedErrors).not.toContain('918273');
    expect(loggedErrors).not.toContain('tok123456');
  });
});
