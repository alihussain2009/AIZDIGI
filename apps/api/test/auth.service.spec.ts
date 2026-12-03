import {
  ConflictException,
  ForbiddenException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { TokenType, UserRole, UserStatus } from '@prisma/client';
import { AuditService } from '../src/audit/audit.module';
import { AuthService } from '../src/auth/auth.service';
import { generateOpaqueToken, sha256Hex } from '../src/common/crypto.util';
import { MailService } from '../src/mail/mail.module';

describe('AuthService security & lifecycle unit tests (without mandatory email verification)', () => {
  function createMockEnv() {
    const users: any[] = [];
    const businesses: any[] = [];
    const freelancerProfiles: any[] = [];
    const tokens: any[] = [];
    const sessions: any[] = [];
    const auditLogs: any[] = [];

    const prismaMock: any = {
      user: {
        findUnique: jest.fn(async ({ where }: any) => {
          return users.find((u) => (where.email ? u.email === where.email : u.id === where.id)) || null;
        }),
        create: jest.fn(async ({ data }: any) => {
          const row = {
            id: `user-${users.length + 1}`,
            emailVerifiedAt: null,
            lastLoginAt: null,
            createdAt: new Date(),
            ...data,
          };
          users.push(row);
          return row;
        }),
        update: jest.fn(async ({ where, data }: any) => {
          const row = users.find((u) => u.id === where.id);
          Object.assign(row, data);
          return row;
        }),
      },
      business: {
        create: jest.fn(async ({ data }: any) => {
          const row = { id: `bus-${businesses.length + 1}`, updatedAt: new Date(), ...data };
          businesses.push(row);
          return row;
        }),
      },
      freelancerProfile: {
        create: jest.fn(async ({ data }: any) => {
          const row = { id: `pro-${freelancerProfiles.length + 1}`, updatedAt: new Date(), ...data };
          freelancerProfiles.push(row);
          return row;
        }),
      },
      authToken: {
        create: jest.fn(async ({ data }: any) => {
          const row = {
            id: `tok-${tokens.length + 1}`,
            attempts: 0,
            usedAt: null,
            createdAt: new Date(),
            ...data,
          };
          tokens.push(row);
          return row;
        }),
        findUnique: jest.fn(async ({ where }: any) => {
          const t = tokens.find((x) => x.tokenHash === where.tokenHash);
          if (!t) return null;
          return { ...t, user: users.find((u) => u.id === t.userId) || null };
        }),
        findFirst: jest.fn(async ({ where }: any) => {
          const matches = tokens
            .filter(
              (x) =>
                x.type === where.type &&
                x.email === where.email &&
                (where.usedAt === null ? x.usedAt === null : true)
            )
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
          const t = matches[0];
          if (!t) return null;
          return { ...t, user: users.find((u) => u.id === t.userId) || null };
        }),
        update: jest.fn(async ({ where, data }: any) => {
          const t = tokens.find((x) => x.id === where.id);
          if (data.attempts?.increment) {
            t.attempts += data.attempts.increment;
          } else {
            Object.assign(t, data);
          }
          return t;
        }),
        updateMany: jest.fn(async ({ where, data }: any) => {
          for (const t of tokens) {
            if (
              (!where.id || t.id === where.id) &&
              (!where.userId || t.userId === where.userId) &&
              (!where.type || t.type === where.type) &&
              (where.usedAt === null ? t.usedAt === null : true)
            ) {
              Object.assign(t, data);
            }
          }
        }),
      },
      session: {
        create: jest.fn(async ({ data }: any) => {
          const row = { id: `ses-${sessions.length + 1}`, revokedAt: null, ...data };
          sessions.push(row);
          return row;
        }),
        updateMany: jest.fn(async ({ where, data }: any) => {
          for (const s of sessions) {
            if (
              (!where.userId || s.userId === where.userId) &&
              (!where.id || s.id === where.id) &&
              (where.revokedAt === null ? s.revokedAt === null : true)
            ) {
              Object.assign(s, data);
            }
          }
        }),
      },
      auditLog: {
        create: jest.fn(async ({ data }: any) => {
          auditLogs.push(data);
          return data;
        }),
      },
      $transaction: jest.fn(async (cb: any) => cb(prismaMock)),
    };

    const audit = new AuditService(prismaMock);
    const mail = {
      ensureConfigured: jest.fn(() => undefined),
      sendPasswordResetEmail: jest.fn(async () => undefined),
    } as unknown as MailService;

    const authService = new AuthService(prismaMock, audit, mail);
    return { authService, users, businesses, freelancerProfiles, tokens, sessions, auditLogs, mail };
  }

  it('registers business and freelancer immediately without SMTP or email verification tokens', async () => {
    const { authService, users, businesses, freelancerProfiles, tokens, sessions, mail, auditLogs } =
      createMockEnv();

    // Even if MailService.ensureConfigured throws (no SMTP configured), registration must succeed!
    (mail.ensureConfigured as jest.Mock).mockImplementation(() => {
      throw new ServiceUnavailableException({ code: 'EMAIL_PROVIDER_NOT_CONFIGURED', message: 'No SMTP' });
    });

    const bizReg = await authService.register(
      {
        fullName: 'Sara Founder',
        email: '  Sara.Founder@Example.COM ',
        password: 'StrongPassword123!',
        role: 'business',
      },
      { ipAddress: '127.0.0.1' }
    );

    expect(bizReg.user.email).toBe('sara.founder@example.com');
    expect(bizReg.user.status).toBe(UserStatus.ACTIVE);
    expect(bizReg.user.emailVerifiedAt).toBeNull();
    expect(bizReg.rawSessionToken.length).toBeGreaterThan(20);
    expect(users[0].passwordHash).toMatch(/^\$argon2id\$/);
    expect(users[0].status).toBe(UserStatus.ACTIVE);
    expect(businesses).toHaveLength(1);
    expect(tokens).toHaveLength(0);
    expect(sessions).toHaveLength(1);
    expect(auditLogs.some((a) => a.action === 'AUTH_REGISTERED')).toBe(true);

    const proReg = await authService.register(
      {
        fullName: 'Rohan Designer',
        email: 'rohan@example.com',
        password: 'FreelancerPassword123!',
        role: 'freelancer',
      },
      {}
    );
    expect(proReg.user.role).toBe('freelancer');
    expect(proReg.user.status).toBe(UserStatus.ACTIVE);
    expect(proReg.user.emailVerifiedAt).toBeNull();
    expect(freelancerProfiles).toHaveLength(1);

    // Duplicate registration with mixed case fails cleanly
    await expect(
      authService.register(
        {
          fullName: 'Duplicate',
          email: 'sara.founder@example.com',
          password: 'StrongPassword123!',
          role: 'business',
        },
        {}
      )
    ).rejects.toThrow(ConflictException);

    // Immediate password login succeeds without verification and rejects wrong password
    await expect(
      authService.login(
        { email: 'sara.founder@example.com', password: 'WrongPassword!' },
        {}
      )
    ).rejects.toThrow(UnauthorizedException);

    const loginOk = await authService.login(
      { email: 'sara.founder@example.com', password: 'StrongPassword123!' },
      {}
    );
    expect(loginOk.user.status).toBe(UserStatus.ACTIVE);
    expect(loginOk.user.emailVerifiedAt).toBeNull();
  });

  it('allows pre-existing UNVERIFIED accounts to log in without faking emailVerifiedAt, while blocking SUSPENDED', async () => {
    const { authService, users } = createMockEnv();

    await authService.register(
      {
        fullName: 'Legacy User',
        email: 'legacy@example.com',
        password: 'LegacyPassword123!',
        role: 'freelancer',
      },
      {}
    );

    // Simulate pre-existing account created when mandatory verification was active
    users[0].status = UserStatus.UNVERIFIED;
    users[0].emailVerifiedAt = null;

    const legacyLogin = await authService.login(
      { email: 'legacy@example.com', password: 'LegacyPassword123!' },
      {}
    );
    expect(legacyLogin.user.status).toBe(UserStatus.ACTIVE);
    expect(legacyLogin.user.emailVerifiedAt).toBeNull();

    // Suspended accounts must STILL be blocked
    users[0].status = UserStatus.SUSPENDED;
    await expect(
      authService.login({ email: 'legacy@example.com', password: 'LegacyPassword123!' }, {})
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects public ADMIN or EXPERT registration and supports invited staff onboarding', async () => {
    const { authService, tokens, users } = createMockEnv();

    await expect(
      authService.register(
        {
          fullName: 'Rogue Admin',
          email: 'rogue@example.com',
          password: 'StrongPassword123!',
          role: 'admin' as any,
        },
        {}
      )
    ).rejects.toThrow(ForbiddenException);

    await expect(
      authService.register(
        {
          fullName: 'Rogue Expert',
          email: 'expert@example.com',
          password: 'StrongPassword123!',
          role: 'expert' as any,
        },
        {}
      )
    ).rejects.toThrow(ForbiddenException);

    await expect(
      authService.login({ email: 'missing@example.com', password: 'AnyPassword123!' }, {})
    ).rejects.toThrow(UnauthorizedException);

    // Invited Admin can activate via STAFF_INVITE token
    const rawInvite = generateOpaqueToken(24);
    tokens.push({
      id: 'tok-invite-1',
      userId: null,
      email: 'invited.admin@aizdigi.test',
      type: TokenType.STAFF_INVITE,
      tokenHash: sha256Hex(rawInvite),
      shortCodeHash: null,
      attempts: 0,
      metadata: { role: UserRole.ADMIN },
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      usedAt: null,
      createdAt: new Date(),
    });

    const accepted = await authService.acceptStaffInvite(
      { token: rawInvite, fullName: 'Invited Admin', password: 'AdminStrongPassword123!' },
      {}
    );
    expect(accepted.user.role).toBe('admin');
    expect(users.some((u) => u.email === 'invited.admin@aizdigi.test' && u.role === UserRole.ADMIN)).toBe(true);
  });

  it('revokes all existing active sessions after password reset and handles SMTP failures honestly on forgotPassword', async () => {
    const { authService, sessions, mail, tokens } = createMockEnv();

    await authService.register(
      {
        fullName: 'Freelancer Dev',
        email: 'pro@example.com',
        password: 'OldPassword123!',
        role: 'freelancer',
      },
      {}
    );

    expect(sessions).toHaveLength(1);
    expect(sessions[0].revokedAt).toBeNull();

    // Forgot + Reset password
    await authService.forgotPassword({ email: 'pro@example.com' }, {});
    const resetPayload = (mail.sendPasswordResetEmail as jest.Mock).mock.calls[0][0];
    const tokenFromUrl = decodeURIComponent(resetPayload.resetUrl.split('token=')[1]);

    await authService.resetPassword(
      { token: tokenFromUrl, newPassword: 'NewStrongPassword456!' },
      {}
    );

    // All existing sessions must be revoked
    expect(sessions[0].revokedAt).toBeInstanceOf(Date);
    // Reset token cannot be reused
    const resetTok = tokens.find(
      (t) => t.type === TokenType.PASSWORD_RESET && t.tokenHash === sha256Hex(tokenFromUrl)
    );
    expect(resetTok.usedAt).toBeInstanceOf(Date);

    // Old password rejected, new password works
    await expect(
      authService.login({ email: 'pro@example.com', password: 'OldPassword123!' }, {})
    ).rejects.toThrow(UnauthorizedException);

    const relogin = await authService.login(
      { email: 'pro@example.com', password: 'NewStrongPassword456!' },
      {}
    );
    expect(relogin.user.role).toBe('freelancer');

    // If SMTP fails during forgotPassword, newly created reset token is invalidated honestly
    (mail.sendPasswordResetEmail as jest.Mock).mockRejectedValueOnce(
      new ServiceUnavailableException({ code: 'EMAIL_DELIVERY_FAILED', message: 'SMTP unavailable' })
    );
    await expect(authService.forgotPassword({ email: 'pro@example.com' }, {})).rejects.toThrow(
      ServiceUnavailableException
    );
    expect(tokens[1].usedAt).toBeInstanceOf(Date);
  });
});
