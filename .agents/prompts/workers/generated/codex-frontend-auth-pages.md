# Worker codex-frontend-auth-pages

## Objective
- Implement full authentication UX for the admin web app: login form, optional register-invite handling, session persistence, and route guards built atop middleware + client provider.
- Wire the frontend to backend contracts for `/api/auth/login`, `/api/auth/register`, `/api/auth/refresh`, and `/api/auth/logout` using fetch/axios utilities.
- Provide reusable `AuthProvider`, `useAuth()` hook, and server/client helpers for checking roles.

## Context
- Scaffold worker establishes basic layout, providers, and middleware skeleton in `apps/admin`.
- API contracts defined in `.agents/shared-context/api-contracts.json` (see `auth-login`, `auth-register-admin`, `auth-refresh`, `auth-logout`). Use these for payload/response typing.
- Components catalog in `.agents/shared-context/components.json`; update with new auth-specific components (LoginForm, AuthCard).
- Business rules in `.agents/shared-context/business-rules.json` (check for auth policies, password requirements). If conflicts or missing info, ask `subagent-backend`.
- Claims required before editing `apps/admin/app/(auth)`, `apps/admin/middleware.ts`, `apps/admin/lib/*`, `apps/admin/components/*`.

## Plan of Action
1. Claim `apps/admin` scope segments (`.agents/claim.sh codex-frontend-auth-pages apps/admin/app/(auth) "auth pages"`, also `components`/`lib` as needed).
2. Review scaffolded middleware/providers; align interfaces (e.g., ensure ThemeProvider exposes slot for AuthProvider layering).
3. Create `apps/admin/lib/api/client.ts` (axios/fetch with base URL from env) and `lib/auth/session.ts` for token storage (cookies via `next/headers`).
4. Implement `AuthClient` service wrapping backend endpoints with robust error handling (map API error codes).
5. Build `AuthProvider` context using `useEffect` to refresh token, expose `login`, `logout`, `currentUser`, `isLoading`. Consider `useRouter` redirect.
6. Flesh out `middleware.ts` to redirect unauthenticated users to `/login` and prevent logged-in users from visiting `/login`. Use `matcher` for protected routes (dashboard/admin) and allow static assets.
7. Create UI components:
   - `components/auth/login-form.tsx` (react-hook-form + zod validation; uses `Button`, `Input` from shadcn).
   - `components/auth/auth-card.tsx` (card layout with logo placeholder, includes error region, skeleton when loading).
   - `components/auth/otp-dialog.tsx` stub if business rules mention 2FA (check `business-rules.json`); otherwise note not implemented.
8. Pages:
   - `app/(auth)/login/page.tsx`: server component using `AuthCard`, handles `redirect` if session already valid.
   - `app/(auth)/register/page.tsx`: optional per PRD; if not required, create placeholder referencing backend invite flow; coordinate with backend via question if unclear.
   - Update `(auth)/layout.tsx` to include metadata and brand background.
9. Client utilities:
   - `hooks/use-auth.ts`
   - `lib/auth/guards.ts` for server route guards (`requireAuth`, `requireRole`).
10. Add tests (at least one basic component test with Vitest/React Testing Library or Next test environment). If test harness absent, document follow-up in notifications.
11. Update shared context `components.json` with new auth components and `tech-decisions.json` if choosing specific libraries (e.g., using cookies vs localStorage).
12. Send notifications: initial progress, blockers (if backend integration missing), completion summary; update `.agents/progress/codex-frontend-auth-pages.json`.
13. Release claims.

## Definition of Done
- `app/(auth)/login/page.tsx` renders functional login form connected to backend; handles success (redirect to `/dashboard`) and error states with toasts.
- Middleware enforces auth guard for `/dashboard` and `/admin/*` routes, bypassing static assets and `/login`.
- `AuthProvider` + `useAuth` expose session, roles, login/logout/refresh flows; tokens stored securely (httpOnly cookie strategy).
- Shared context updated with `LoginForm`, `AuthCard`, and notes about guard strategy.
- Lint/typecheck/test succeed for touched areas; progress JSON + notifications reflect completion; claims released.

## Deliverables
- `apps/admin/lib/api/client.ts`, `lib/auth/session.ts`, `lib/auth/guards.ts`.
- `apps/admin/hooks/use-auth.ts`.
- Updated `middleware.ts`, `app/(auth)/layout.tsx`, `app/(auth)/login/page.tsx`, `app/(auth)/register/page.tsx` (if required).
- `apps/admin/components/auth/*.tsx` (login form, card, context loader, optional OTP stub).
- Tests under `apps/admin/__tests__/` or `apps/admin/components/auth/__tests__/` verifying form validation.
- Shared-context + notifications updates.

## Sync Loop Reminder
- Every ≤2 min: heartbeat progress JSON, poll `questions.jsonl` for assignments, answer via `.agents/answer-question.sh` when needed.
- On blockers (e.g., missing backend endpoints), send `blocker` notification and/or ask `subagent-backend` referencing contract ID.
