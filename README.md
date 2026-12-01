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
- [x] **Feature 03 — Role-Based Dashboards & Command Centers**: Complete
  - Onboarding refinements: left-side vertical step progress sidebar on all onboarding flows and persistent file-upload image inputs (`ImageUploadField`) replacing URL text fields across onboarding, profile, and organization forms.
  - Four independent role-based dashboards with live database-backed analytics: Individual (`/dashboard/individual`), Business / Corporate (`/dashboard/business` with active business switcher & Sandbox/Live toggle), Banking / Enterprise (`/dashboard/enterprise` command center), and NexCheck Administration Command Center (`/admin`, `/admin/users` detail view, `/admin/organizations?filter=PENDING_REVIEW`, `/admin/monitoring`, `/admin/incidents`).
- [x] **Feature 05 — API Key Management, Service Entitlements & Administrative Access Approval**: Complete
  - Customer Developer Portal (`/developer`) for Business/Corporate and Banking/Enterprise accounts: honest 28-service catalogue across 6 categories, service access requests (strictly admin-gated with zero self-approval controls), approved entitlements view, scoped API key creation/editing/rotation/suspension/revocation with one-time secret reveal modal, and entitlement audit history.
  - Super Administrator Service Access Control (`/admin/entitlements`) & API Key Oversight (`/admin/api-keys`): approval queue (Approve / Request Info / Reject with mandatory reason), direct service assignment, two-step Approve → Activate, immediate Suspend / Restore / Revoke, bulk entitlement controls, honest catalogue governance, and safe cross-organization API key directory.

## Environment Variables

- `NEXT_PUBLIC_API_BASE_URL` — Base URL of `nexcheck-backend` (e.g., `https://creative-rebirth-staging-f7f71ac2.up.railway.app/api/v1`)
- `GITHUB_PAGES=true` — Enables static export (`output: 'export'`) with `/nexcheck-dashboard` basePath for GitHub Pages deployment.
