# NexCheck Dashboard (`@nexcheck/dashboard`)

Enterprise web portal for NexCheck (Nohhby Technologies Limited), built with Next.js App Router, React 19, TypeScript, and Tailwind CSS v4.

## Feature 01 — Authentication & Onboarding Screens

- `/login` — One-screen split-panel login experience (Email, Password visibility toggle, Remember Me, Forgot Password, Resend Verification, and inline Banking/Enterprise TOTP 2FA setup & challenge).
- `/signup` — One-screen split-panel account registration supporting all three tiers (`INDIVIDUAL`, `BUSINESS_CORPORATE`, `BANKING_ENTERPRISE`) with conditional organization input, password strength indicator, and Terms acceptance.
- `/forgot-password` — Password recovery request.
- `/reset-password` — Password reset completion with session invalidation.
- `/verify-email` — Email activation via token query param or manual token entry.
- `/onboarding/individual`, `/onboarding/business`, `/onboarding/enterprise` — Role- and account-type-protected onboarding staging routes with session restoration, 2FA management, and logout.

## Brand Identity

- Deep Trust Navy `#031E49`, Verified Emerald `#00B16A`, Royal Blue `#0B5ED7`, Midnight Navy `#061224`, Soft Slate `#F8FAFC`
- Plus Jakarta Sans & Inter typography
- Approved NexCheck logos, icons, and favicons in `public/brand/` and `src/app/`

## Scripts

```bash
cp .env.example .env.local
pnpm install
pnpm run dev
pnpm run build
pnpm test
```
