# NexCheck Dashboard

Official frontend web portal for **NexCheck** (Nohhby Technologies Limited), built with Next.js 15, TypeScript, and Tailwind CSS.

## Implemented Features & Master Checklist

- [x] **Feature 01 — Authentication (Login & Signup)**: Complete
  - Single-screen Login (`/login`), standard single-screen Signup (`/signup`), email verification (`/verify-email`), password recovery (`/forgot-password`, `/reset-password`), mandatory Banking/Enterprise TOTP 2FA enrollment & verification.
- [x] **Feature 02 — User Onboarding, Profile Management & Administration Access Foundation**: Complete
  - Account-type selection (`/onboarding`) and structured multi-step onboarding with saved backend progress for Individual (`/onboarding/individual`), Business/Corporate (`/onboarding/business`), and Banking/Enterprise (`/onboarding/enterprise`).
  - Individual Profile management (`/profile`) with live completion indicator.
  - Multi-Business & Institutional Organization management (`/organizations`) with active business switcher, default selection, archiving, and RBAC member/role management (`OWNER`, `ADMIN`, `DEVELOPER`, `VIEWER`).
  - Internal Administration Dashboard Foundation (`/admin`, `/admin/users`, `/admin/organizations`, `/admin/administrators`, `/admin/roles`, `/admin/audit-logs`, `/admin/settings`) strictly isolated to MFA-verified internal staff with granular permission gating.

## Environment Variables

- `NEXT_PUBLIC_API_BASE_URL` — Base URL of `nexcheck-backend` (e.g., `https://creative-rebirth-staging-f7f71ac2.up.railway.app/api/v1`)
- `GITHUB_PAGES=true` — Enables static export (`output: 'export'`) with `/nexcheck-dashboard` basePath for GitHub Pages deployment.
