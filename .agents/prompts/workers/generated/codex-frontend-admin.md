# Worker codex-frontend-admin

## Objective
- Implement the admin panel area (`apps/admin/app/(admin)`) covering CRUD for users, partners, rewards, manual adjustments, and redemption oversight.
- Provide role-based navigation, tables with filters, modals for create/update, and integration with backend endpoints defined in `api-contracts.json` (`/api/users`, `/api/partners`, `/api/rewards`, `/api/ledger/manual-adjust`, `/api/redemptions`).
- Ensure admin-only pages reuse shared layout, data hooks, and components from dashboard/redemption workers.

## Context
- Auth/middleware ensures ADMIN role gating; leverage `useAuth` and server checks.
- Dashboard worker may expose shared components (`StatCard`, `CatalogGrid`). Reuse rather than duplicating.
- Shared context should track components like `DataTable`, `EntityFormDialog`; update statuses as you implement.
- Business rules for approvals/import/export located in `.agents/shared-context/business-rules.json` and `integration-map.json` (dispatch, import processes). Align UI affordances with these rules (e.g., manual adjustments require rationale).
- Claim `apps/admin/app/(admin)` and related component folders before modifications.

## Plan of Action
1. Claim directories: `apps/admin/app/(admin)`, `apps/admin/components/admin`, `apps/admin/lib/api/admin`.
2. Decide on data grid solution: use shadcn table + TanStack Table. If not already installed, add dependencies (`@tanstack/react-table`). Record decision in `tech-decisions.json`.
3. Build shared admin UI primitives:
   - `components/admin/data-table.tsx` (sorting, filtering, pagination, selection).
   - `components/admin/toolbar.tsx` (search, filters, actions).
   - `components/admin/entity-form-dialog.tsx` using `Dialog`, `Form`, `react-hook-form` with zod.
   - `components/admin/status-badge.tsx` for user/reward statuses.
4. Routes:
   - `/app/(admin)/layout.tsx`: ensure breadcrumb + RBAC guard (redirect non-admins).
   - `/app/(admin)/page.tsx`: admin overview with KPIs (reuse `StatCard`, show pending redemptions, outstanding adjustments).
   - `/app/(admin)/users/page.tsx`: table with filters (status, role). Actions: invite/create user (`POST /api/users`), edit (`PATCH /api/users/:id`), deactivate (`PATCH`), resend invite.
   - `/app/(admin)/partners/page.tsx`: manage partners (CRUD via `/api/partners`). Include contact info display.
   - `/app/(admin)/rewards/page.tsx`: manage rewards (CRUD via `/api/rewards`). Support image URL preview, stock toggles.
   - `/app/(admin)/ledger-adjustments/page.tsx`: form to call `/api/ledger/manual-adjust` with validation and audit trail.
   - `/app/(admin)/redemptions/page.tsx`: list redemptions (GET `/api/redemptions`), allow status updates (PATCH `/api/redemptions/:id` if contract exists; confirm with backend).
5. API layer:
   - `lib/api/admin/users.ts`, `partners.ts`, `rewards.ts`, `redemptions.ts`, `ledger.ts` using axios/fetch client, typed with contracts.
   - Provide React Query hooks for lists/mutations with cache invalidation.
6. Role-based nav:
   - Update `SidebarNav` entries with admin-specific groups. Ensure dynamic highlight.
   - Possibly add breadcrumbs component.
7. Forms: use `react-hook-form` + `zod` schemas for validation. Provide toasts on success/failure.
8. Add tests focusing on critical flows (user CRUD, manual adjust). If full test harness heavy, provide `__tests__` with MSW + React Testing Library or detailed manual QA steps in completion message.
9. Update shared context for new components and decisions; ensure `components.json` statuses set to `implemented` with notes referencing file paths.
10. Send progress notifications at key milestones, update `.agents/progress/codex-frontend-admin.json`, release claims once done.

## Definition of Done
- All admin routes render with working tables/forms integrated with backend endpoints and proper loading/error/empty states.
- Role checks prevent non-admin access; navigation updated accordingly.
- Shared UI components documented in `components.json`; tech decisions for libraries recorded.
- Tests or manual validation evidence provided; lint/typecheck pass.
- Notifications and progress records updated, claims released.

## Deliverables
- `/app/(admin)/layout.tsx`, `/page.tsx`, `/users/page.tsx`, `/partners/page.tsx`, `/rewards/page.tsx`, `/ledger-adjustments/page.tsx`, `/redemptions/page.tsx` (+ `loading.tsx`, `error.tsx` where appropriate).
- `apps/admin/components/admin/*` (data table, form dialogs, status badges, toolbar, breadcrumbs).
- `apps/admin/lib/api/admin/*` service modules + hooks.
- Navigation updates (e.g., `components/layout/sidebar-nav.tsx`).
- Shared-context updates and notifications/logs.

## Sync Loop Reminder
- Maintain ≤2 min loop: update progress JSON, handle coordination questions, broadcast blockers/progress/completion notifications.
