# AIZDIGI Backend API (Phase 1 Foundation)

NestJS + TypeScript + Prisma + MySQL 8.x backend for **AIZDIGI**, powering secure account authentication, cookie-based sessions, CSRF protection, 12 seeded service categories, and persistent 7-step Business onboarding.

---

## 1. Prerequisites

- **Node.js**: v20+ (verified on v24.13.1) & npm 10+
- **MySQL Server**: 8.0+ running on `127.0.0.1:3306`
- **MySQL Workbench** (optional GUI) or `mysql` CLI

---

## 2. Database Setup (MySQL Server 8.x & MySQL Workbench)

1. Open **MySQL Workbench** and connect to your local MySQL 8.0 instance.
2. Create the development database and a dedicated least-privilege database user (avoid using `root` in application `.env`):

```sql
CREATE DATABASE IF NOT EXISTS aizdigi_dev
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'aizdigi_user'@'localhost' IDENTIFIED BY 'YOUR_STRONG_LOCAL_PASSWORD';
CREATE USER IF NOT EXISTS 'aizdigi_user'@'127.0.0.1' IDENTIFIED BY 'YOUR_STRONG_LOCAL_PASSWORD';

GRANT ALL PRIVILEGES ON aizdigi_dev.* TO 'aizdigi_user'@'localhost';
GRANT ALL PRIVILEGES ON aizdigi_dev.* TO 'aizdigi_user'@'127.0.0.1';
FLUSH PRIVILEGES;
```

> **Note:** Prisma migrations (`migrate dev`) create a temporary shadow database automatically when needed. If you run `npm run prisma:migrate` with a non-root user, either run `npm run prisma:deploy` for the committed `prisma/migrations/` folder or grant `CREATE` on `*.*` for local dev shadow databases only.

---

## 3. Environment Configuration

Copy the template and configure your local credentials:

```bash
cd apps/api
cp .env.example .env
```

Update `apps/api/.env`:

- `DATABASE_URL="mysql://aizdigi_user:YOUR_STRONG_LOCAL_PASSWORD@127.0.0.1:3306/aizdigi_dev"`
- `SESSION_SECRET` — strong random string (`>= 32` characters)
- `APP_ORIGIN="http://localhost:5173"`
- `PUBLIC_APP_URL="http://localhost:5173"`
- `MAIL_FROM`, `MAIL_SMTP_HOST`, `MAIL_SMTP_PORT`, `MAIL_SMTP_SECURE`, `MAIL_SMTP_USER`, `MAIL_SMTP_PASS` (real SMTP credentials required to deliver verification and password-reset emails)

---

## 4. Install, Migrate & Seed

From `apps/api/`:

```bash
npm install
npx prisma generate
npm run prisma:deploy
npm run prisma:seed
```

To verify seeded data in MySQL Workbench:

```sql
USE aizdigi_dev;
SHOW TABLES;
SELECT code, slug, name, sort_order FROM service_categories ORDER BY sort_order;
```

Expected rows: **12** official AIZDIGI service categories (`branding`, `logo-design`, `website-development`, `photography`, `video-editing`, `social-media-management`, `performance-marketing`, `seo`, `content-writing`, `influencer-services`, `analytics`, `business-consultancy`).

---

## 5. Initial Admin Account Bootstrap

Public signup (`/api/v1/auth/register`) strictly allows `BUSINESS` and `FREELANCER` roles only.
To provision the initial Admin account safely without hardcoded passwords:

```bash
cd apps/api
npm run bootstrap:admin -- --email admin@yourcompany.com --name "Platform Admin" --password "YourStrongAdminPass123!"
```

This hashes the password with **Argon2id**, marks the user `ACTIVE` + verified, and inserts an `ADMIN_BOOTSTRAP_CREATED` audit record in `audit_logs`.

---

## 6. Running Backend & Frontend Together

**Terminal 1 — Backend API (`http://localhost:4000/api/v1`):**
```bash
cd apps/api
npm run start:dev
```

**Terminal 2 — Frontend Vite Dev Server (`http://localhost:5173`, proxies `/api/*` -> `http://localhost:4000`):**
```bash
npm run dev
```

Health check URL:
`GET http://localhost:4000/api/v1/health`

---

## 7. Email Setup (SMTP)

In `apps/api/.env`, set real SMTP provider credentials (for example Gmail App Password, Resend SMTP, Brevo SMTP, or Mailtrap):
```env
MAIL_FROM="AIZDIGI <your-verified-sender@yourdomain.com>"
MAIL_SMTP_HOST="smtp.yourprovider.com"
MAIL_SMTP_PORT=587
MAIL_SMTP_SECURE=false
MAIL_SMTP_USER="smtp-username"
MAIL_SMTP_PASS="smtp-password-or-app-password"
```
If SMTP is not configured or delivery fails, the API rejects verification-email sends cleanly with `EMAIL_PROVIDER_NOT_CONFIGURED` or `EMAIL_DELIVERY_FAILED` (`503`) rather than logging plaintext verification codes or claiming an email was sent.

---

## 8. Running Tests

```bash
cd apps/api
npm run typecheck
npm run lint
npm run build
npm test
```

---

## 9. Scope Deferred to Later Phases

The following remain intentionally deferred (keeping existing frontend prototype views untouched during Phase 1):
- **Phase 2:** Freelancer profiles, portfolios, certifications, verification workflows, live Marketplace DB queries, Hiring / Proposals / Engagements / Milestones / Deliverables.
- **Phase 3:** AI Advisor orchestration, live subscription checkout / Razorpay webhooks, real-time Messaging WebSockets, Admin review queues, Growth Expert workspace & Analytics.
- **OAuth:** Google Single Sign-On (`AUTH-06`) remains an explicitly labeled non-connected preview pending production Google OAuth client credentials.
