# Worker codex-mobile-dashboard

## Objective
- Build authenticated mobile screens for participant dashboard: saldo/estatísticas, histórico de atividades e catálogo de recompensas.
- Integrate with backend endpoints using React Query, reuse Session context, and deliver polished UI components with loading/empty/error states.
- Expose reusable components (cards, history list, catalog grid) for future reuse and document them in shared context.

## Context
- Expo Router scaffold + auth layer provided by previous workers. Session data (user id, tokens) available via `useSession()`.
- Backend endpoints (per `.agents/shared-context/api-contracts.json`):
  - `GET /api/ledger/summary` (planned) → fallback to `/api/users/:userId/balance` and derived metrics if summary not ready.
  - `GET /api/ledger/activities` for timeline (filters: `partnerId`, `category`, pagination via cursor/limit).
  - `GET /api/rewards` for catalog (question open whether MEMBERS have access; coordinate with backend using question `q-1762005584-110221`).
  - `GET /api/redemptions/me` for recent redemptions (optional to display status).
- UI references: components registry currently lists only web components. Mobile team must register new ones (e.g., `PointsSummaryCard`, `ActivityList`, `RewardCatalogList`).
- PRD requirements: dashboard shows saldo atual, histórico com descrição (ex: “Doação de 1kg...”), catálogo filtrável por parceiro/categoria, CTA para resgatar.
- Maintain CBP: polls ≤2 min, update `.agents/progress/codex-mobile-dashboard.json`, send notifications, manage claims.

## Constraints & Notes
- Respect design tokens in `src/styles/theme.ts` and primitives from `src/components/ui`. Extend them as needed (e.g., chip, badge, tabs) and record updates.
- Ensure screens are accessible: proper semantics for `Pressable`, `aria-role` analogs, focus management after fetch.
- Use React Query queries with caching keys by user id; configure stale times to avoid refetch storms.
- Provide offline-friendly messaging (e.g., fallback text when request fails) and allow retry via pull-to-refresh.
- Avoid blocking operations on the UI thread; prefer `FlatList`/`SectionList` with keyExtractor.
- All API calls must attach bearer token via `api-client` helper established previously; ensure queries gracefully handle 401 by relying on SessionProvider refresh.

## Plan of Action
1. Claim `apps/mobile`: `.agents/claim.sh codex-mobile-dashboard apps/mobile "dashboard implementation"`.
2. Review scaffolding & auth to understand available providers/hooks.
3. Implement data layer utilities:
   - `src/services/ledger-service.ts`: methods `getSummary`, `getActivities` (support filters/pagination), using `api-client`.
   - `src/services/rewards-service.ts`: `getCatalog`, `getRewardById` (if needed) with ability to filter by category/partner/search.
   - Add TypeScript models under `src/types/ledger.ts`, `src/types/reward.ts`.
4. Build React Query hooks: `useLedgerSummary`, `useLedgerActivities`, `useRewardCatalog`, `useMyRedemptions` (optional) in `src/hooks` with proper keys and infinite scroll pagination where applicable.
5. Implement UI components:
   - `PointsSummaryCard` (saldo, ganhos totais, resgates, pontos expirando).
   - `ActivityList` / `ActivityListItem` with icons, timestamp, delta.
   - `RewardCard`, `RewardFilterBar` (partner/category chips, search).
   - Loading skeletons for each section, empty states with CTA.
6. Screen wiring:
   - `app/(app)/dashboard.tsx`: compose summary + recent activities + quick catalog preview.
   - `app/(app)/history.tsx`: full history with filters and infinite scroll.
   - `app/(app)/catalog.tsx`: catalog list/grid, filter controls, `onSelectReward` navigating to `/redeem` stack with selected reward params.
   - Provide `useFocusEffect` to refetch on focus where necessary.
7. Add analytics/log instrumentation placeholder (`console.log` or `TODO` for actual service) noting user interactions.
8. Update shared context `components.json` with new mobile components (cards, lists, filter bar) and mark owner `codex-mobile-dashboard`.
9. Document behavior in `apps/mobile/README.md` (data fetching, caching strategy, filter options, fallback when summary endpoint unavailable).
10. Write tests:
    - Hook tests using React Query + MSW (if available) or manual fetch mock verifying caching keys.
    - Screen snapshot/interaction tests for Dashboard & Catalog (loading, success, empty).
11. Run lint/test/typecheck scripts; report results via notification. Handle missing endpoint scenario by raising question/blocker if backend unresolved.
12. Release claim, send completion notification with summary + any follow-up tasks for redeem worker. Update `.agents/progress/codex-mobile-dashboard.json`.

## Definition of Done
- Dashboard, History, Catalog screens fully implemented with data fetching, filters, and navigation to redeem flow.
- Reusable components extracted and registered in shared context.
- API integrations robust (handles loading, error, empty states, offline retry) and covered by tests.
- Documentation updated; scripts pass; claims released and notifications emitted.

## Deliverables
- `src/services/ledger-service.ts`, `src/services/rewards-service.ts`, supporting type definitions and hooks.
- UI components in `src/components/dashboard/*` and `src/components/catalog/*` (or similar) plus updates to `src/components/ui` if expanded.
- Updated screens under `app/(app)/dashboard.tsx`, `history.tsx`, `catalog.tsx`.
- Tests for hooks/screens under `__tests__` or `src/__tests__`.
- Shared context & README updates, progress JSON + notifications.

## Sync Loop Reminder
- Every ≤2 minutes: update progress file, read coordination JSONLs, respond to questions, and emit concise `progress` notifications.
- If blocked by missing API access for members (catalog) or ledger summary not implemented, mark blocker and coordinate with `subagent-backend` / `subagent-mobile` to align workaround.
