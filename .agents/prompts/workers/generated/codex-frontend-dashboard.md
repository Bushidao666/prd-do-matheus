# Worker codex-frontend-dashboard

## Objective
- Deliver the member dashboard experience under `apps/admin/app/(dashboard)` including summary KPIs, activity timeline, and rewards catalog preview.
- Consume backend endpoints for ledger summary, activities, catalog, and redemption preview; surface loading/error/empty states with shadcn components.
- Provide reusable components (`StatCard`, `ActivityTimeline`, `CatalogGrid`) scoped for reuse in admin pages.

## Context
- Scaffold + auth workers produce layout shell, auth context, and middleware. Reuse `AuthProvider`/`useAuth` for session data.
- API references (see `.agents/shared-context/api-contracts.json`): `ledger-summary`, `ledger-activities`, `catalog-list` (`/api/catalog`), `catalog-item` (`/api/catalog/:id`), `redemptions-preview` if available. Check `status`; if pending, coordinate with backend.
- Business rules around points expiry/resgates in `.agents/shared-context/business-rules.json`.
- Components registry `.agents/shared-context/components.json` already lists base entries for `StatCard`, etc.; update status/details as you refine.
- Ensure TypeScript types align with backend responses; consider generating Zod schemas for runtime safety.

## Plan of Action
1. Claim necessary paths (`apps/admin/app/(dashboard)`, `apps/admin/components/dashboard`, `apps/admin/lib/api`) before editing.
2. Extend API client with hooks/services:
   - `lib/api/ledger.ts` for `/api/ledger/summary` & `/api/ledger/activities`.
   - `lib/api/catalog.ts` for `/api/catalog` & `/api/catalog/:id`.
   - Provide `useLedgerSummary`, `useLedgerActivities`, `useCatalog` hooks using React Query or SWR (choose and document). If library not yet installed, add dependency (`@tanstack/react-query`) and wrap provider in root layout.
3. Implement UI components:
   - `components/dashboard/stat-card.tsx` (if placeholder exists, upgrade with props for trend, delta, icon).
   - `components/dashboard/activity-timeline.tsx` rendering grouped timeline with filters (partner/category) using shadcn `Badge`, `Popover`, `Skeleton`.
   - `components/dashboard/catalog-grid.tsx` with filtering controls (search input, select partner) and responsive grid.
   - Loading skeleton components in `components/dashboard/skeletons.tsx`.
4. Compose `/app/(dashboard)/page.tsx` using server component fetching summary (or `Suspense` boundary + client components). Provide breadcrumbs, quick actions (link to catalog history, redemption). Use `Metadata` export.
5. Add nested routes:
   - `/app/(dashboard)/catalog/page.tsx`: dedicated catalog with filters, infinite scroll/pagination.
   - `/app/(dashboard)/history/page.tsx`: table view of activities with CSV export placeholder (link to future integrations).
6. Implement error boundaries or fallback UI (e.g., `components/dashboard/dashboard-error-boundary.tsx`). Hook into Next `error.tsx` for route group.
7. Handle zero-state messaging (no points, no catalog). Provide callout using `Alert` component.
8. Update shared context for new/refined components and decisions (e.g., adopting React Query). If introducing new libs, add to workspace dependencies.
9. Validate lint/typecheck/tests; add component tests or hook tests if possible (React Testing Library + MSW stubs). Document results.
10. Release claims, send completion notification summarizing key endpoints integrated, update progress JSON.

## Definition of Done
- `/app/(dashboard)/page.tsx`, `/catalog`, `/history` render data-driven UI using backend endpoints with graceful loading/error handling.
- Hooks/services exist for ledger summary, activities, and catalog; types align with contracts.
- UI components registered/updated in shared context with ownership and status `implemented`.
- React Query (or chosen data layer) provider wired at layout level (if new dependency, included in package.json and providers).
- Tests or documented manual validation proof plus lint/typecheck passing.
- Notifications + progress JSON updated; claims released.

## Deliverables
- `apps/admin/app/(dashboard)/page.tsx`, `catalog/page.tsx`, `history/page.tsx`, optional `error.tsx`/`loading.tsx` files.
- `apps/admin/components/dashboard/*` (StatCard, ActivityTimeline, CatalogGrid, FilterBar, Skeleton components).
- `apps/admin/lib/api/ledger.ts`, `lib/api/catalog.ts`, `hooks/use-ledger-summary.ts`, `hooks/use-catalog.ts` (or similar).
- Provider updates (`components/providers/query-provider.tsx` if React Query introduced) and layout modifications to include provider.
- Shared-context updates (`components.json`, `tech-decisions.json`).

## Sync Loop Reminder
- Heartbeat progress JSON every ≤2 min, respond to coordination questions, send notifications for `progress` (milestones), `blocker` when waiting on backend data, `completion` upon finish.
