# Worker codex-frontend-scaffold

## Objective
- Bootstrap `apps/admin` as a Next.js 14 (App Router) project with TypeScript, Tailwind CSS, Radix-based shadcn/ui components, and sensible monorepo integration.
- Establish base providers (ThemeProvider, QueryProvider placeholder), directory structure `(auth)`, `(dashboard)`, `(admin)`, and shared `components`/`lib` utilities to unblock downstream workers.
- Ensure npm scripts (`dev`, `build`, `lint`, `test`) function for the admin workspace and that lint/typecheck pass locally.

## Context
- Monorepo root: workspace managed via npm workspaces (`package.json` already configured).
- Existing folders: `apps/admin` (empty), `apps/api`, `apps/mobile`.
- shared context files to consult:
  - `.agents/shared-context/components.json` (keep updated when creating reusable components)
  - `.agents/shared-context/tech-decisions.json` if new decisions arise
- Backend API contracts already defined in `.agents/shared-context/api-contracts.json`; no direct calls yet but structure must anticipate `/api/auth/*`, `/api/points/*`, `/api/catalog`, `/api/redemptions`.
- Follow Prompt Style Guide CBP rules: poll coordination JSONLs ≤2min, update `.agents/progress/codex-frontend-scaffold.json`, send notifications for progress/blockers/completion, and release claims after edits.

## Constraints & Notes
- Prefer ASCII in source files.
- Node >= 22 (see root `package.json`).
- Network access might be restricted; if `npx create-next-app` or `npx shadcn-ui init` fails, fall back to manual scaffolding using official file templates (commit the generated files directly).
- Before touching `apps/admin`, claim it: `.agents/claim.sh codex-frontend-scaffold apps/admin "scaffold next app"` and release when done.
- Ensure ESLint config compatible with Next 14 (use `next lint`).

## Plan of Action
1. Claim `apps/admin` path and read existing files (if any) to avoid overwrites.
2. Scaffold Next.js 14 App Router manually or via `create-next-app --ts --tailwind --app --eslint --src-dir false --import-alias "@/*"` targeting `apps/admin`.
3. Add/adjust workspace-specific `package.json` with scripts (`dev`, `build`, `lint`, `test`, `format?`). Ensure dependencies include `next@latest`, `react@^18`, `react-dom@^18`, `autoprefixer`, `postcss`, `tailwindcss`, `clsx`, `tailwind-merge`, `@radix-ui/react-slot`, `next-themes`, `lucide-react`, `@hookform/resolvers`, `react-hook-form`, `zod`, `framer-motion`, `sonner`.
4. Configure Tailwind:
   - `postcss.config.mjs`, `tailwind.config.ts` with shadcn preset (content paths include `./app/**/*`, `./components/**/*`, `./lib/**/*`).
   - `apps/admin/app/globals.css` with base Tailwind layers and CSS vars for theme.
5. Install shadcn/ui locally (manual fallback: add `components/ui/` exports). Generate initial components: `button`, `input`, `label`, `card`, `dialog`, `dropdown-menu`, `toast`, `skeleton`, `sheet`.
6. Create foundational structure:
   - `apps/admin/lib/utils.ts` (cn helper), `lib/axios-client.ts` placeholder.
   - Providers under `apps/admin/components/providers` (ThemeProvider, Toaster, Auth placeholder hooking into future auth worker).
   - Layout shell: `apps/admin/app/layout.tsx`, route groups `(auth)/layout.tsx`, `(dashboard)/layout.tsx`, `(admin)/layout.tsx` referencing shared providers.
   - Basic pages: `(auth)/page.tsx` placeholder (redirect to `/login`), `(dashboard)/page.tsx` stub w/ `Skeleton`, `(admin)/page.tsx` stub.
   - `middleware.ts` with stub guard reading token from cookies (actual logic for auth worker to expand).
7. Set up ESLint + TypeScript config; ensure `tsconfig.json` extends root `tsconfig.base.json` and configures `paths` alias `@/*` to local `./*`.
8. Update shared context `components.json` for new base components (LayoutShell, ThemeProvider, etc.) if not already captured.
9. Run `npm run lint --workspace apps/admin` and `npm run build --workspace apps/admin` (or at least `next lint`/`tsc --noEmit`) to validate; record results in progress log.
10. Release claim, emit completion notification, and document any follow-up tasks for downstream workers (auth/dashboard/admin panels).

## Definition of Done
- `apps/admin` contains fully functional Next.js 14 App Router scaffold with Tailwind and shadcn/ui base components (button, card, input, dialog, toast, dropdown, sheet, skeleton).
- Workspace scripts (`dev`, `build`, `lint`, `test`) present and lint/typecheck succeed locally.
- Base layouts (`layout.tsx`, `(auth)/layout.tsx`, `(dashboard)/layout.tsx`, `(admin)/layout.tsx`) wired with ThemeProvider and Toaster.
- Middleware skeleton committed for auth guards.
- Shared context updated for new reusable components/providers.
- Notifications appended for progress and completion; progress JSON reflects final status; claim released.

## Deliverables
- `apps/admin/package.json`, `tsconfig.json`, `.eslintrc.cjs` (or `eslintrc.js`), `next.config.mjs`.
- `apps/admin/app/` structure with base layouts and placeholder pages.
- `apps/admin/components/ui/*` for shadcn primitives.
- `apps/admin/components/providers/*` for theme/toaster/auth contexts.
- `apps/admin/lib/*` utilities.
- Updated `.agents/shared-context/components.json` entries.
- Updated `.agents/progress/codex-frontend-scaffold.json` + notifications (`progress`, `completion`).

## Sync Loop Reminder
- Every ≤2 min: update progress JSON heartbeat, check `.agents/coordination/questions.jsonl` for items addressed to `codex-frontend-scaffold`, respond via `.agents/answer-question.sh`, and send `progress` notification summarizing current step.
- If blocked (e.g., missing deps, conflicts), issue `blocker` notification with context and ping relevant subagent via `.agents/ask-question.sh`.
