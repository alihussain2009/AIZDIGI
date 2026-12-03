import argon2 from 'argon2';
import { PrismaClient, UserRole, UserStatus } from '@prisma/client';
import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { normalizeEmail } from '../common/crypto.util';

interface BootstrapArgs {
  email?: string;
  name?: string;
  password?: string;
}

function parseCliArgs(argv: string[]): BootstrapArgs {
  const parsed: BootstrapArgs = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--email' && argv[i + 1]) {
      parsed.email = argv[++i];
    } else if (arg.startsWith('--email=')) {
      parsed.email = arg.slice('--email='.length);
    } else if (arg === '--name' && argv[i + 1]) {
      parsed.name = argv[++i];
    } else if (arg.startsWith('--name=')) {
      parsed.name = arg.slice('--name='.length);
    } else if (arg === '--password' && argv[i + 1]) {
      parsed.password = argv[++i];
    } else if (arg.startsWith('--password=')) {
      parsed.password = arg.slice('--password='.length);
    }
  }
  return parsed;
}

function validatePassword(password: string): void {
  if (password.length < 10) {
    throw new Error('Admin password must be at least 10 characters long.');
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    throw new Error(
      'Admin password must contain uppercase letters, lowercase letters, and at least one number.'
    );
  }
}

async function promptMissingValues(initial: BootstrapArgs): Promise<Required<BootstrapArgs>> {
  const emailRaw = initial.email || process.env.ADMIN_BOOTSTRAP_EMAIL || '';
  const nameRaw = initial.name || process.env.ADMIN_BOOTSTRAP_NAME || '';
  const passwordRaw = initial.password || process.env.ADMIN_BOOTSTRAP_PASSWORD || '';

  if (emailRaw && nameRaw && passwordRaw) {
    return { email: emailRaw, name: nameRaw, password: passwordRaw };
  }

  if (!input.isTTY) {
    throw new Error(
      'Missing required admin parameters. Pass --email, --name, and --password (or set ADMIN_BOOTSTRAP_EMAIL, ADMIN_BOOTSTRAP_NAME, ADMIN_BOOTSTRAP_PASSWORD).'
    );
  }

  const rl = createInterface({ input, output });
  try {
    const email = emailRaw || (await rl.question('Admin email: '));
    const name = nameRaw || (await rl.question('Admin full name: '));
    const password = passwordRaw || (await rl.question('Admin password (min 10 chars, upper+lower+digit): '));
    return { email, name, password };
  } finally {
    rl.close();
  }
}

async function main() {
  const prisma = new PrismaClient();
  try {
    const cli = parseCliArgs(process.argv.slice(2));
    const { email, name, password } = await promptMissingValues(cli);

    const normalizedEmail = normalizeEmail(email);
    const trimmedName = name.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      throw new Error('Please provide a valid admin email address.');
    }
    if (trimmedName.length < 2) {
      throw new Error('Please provide a valid admin full name.');
    }
    validatePassword(password);

    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      throw new Error(`An account already exists for ${normalizedEmail}. Refusing to overwrite.`);
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1,
    });

    const created = await prisma.$transaction(async (tx) => {
      const admin = await tx.user.create({
        data: {
          email: normalizedEmail,
          fullName: trimmedName,
          passwordHash,
          role: UserRole.ADMIN,
          status: UserStatus.ACTIVE,
          emailVerifiedAt: new Date(),
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          status: true,
          createdAt: true,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: admin.id,
          action: 'ADMIN_BOOTSTRAP_CREATED',
          entityType: 'user',
          entityId: admin.id,
          metadata: {
            email: admin.email,
            role: admin.role,
            method: 'cli_bootstrap',
          },
        },
      });

      return admin;
    });

    console.log(
      `Admin account created successfully: id=${created.id} email=${created.email} role=${created.role} status=${created.status}`
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Admin bootstrap failed:', err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
