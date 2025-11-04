# Worker codex-frontend-redemption

## Objective
- Build the reward redemption flow for members under `apps/admin/app/(dashboard)/redemption/[id]` including reward detail view, confirmation dialog, quantity selector, and success tracking.
- Integrate with backend endpoints: `/api/catalog/:id` for details, `/api/redemptions` (POST) for submission, and `/api/redemptions/me` for history refresh.
- Surface dispatch information and balance updates post-redemption.

## Context
- Dashboard worker creates catalog list entry points linking to this dynamic route.
- Auth worker manages session tokens and `useAuth` hook. Use `Authorization` headers/cookies accordingly.
- Business rules: redemption quantity limits, partner contact details, dispatch channels (see `.agents/shared-context/business-rules.json`). Confirm ambiguous requirements via question to backend/integrations.
- Shared components list may already include `redemption-modal`; ensure actual implementation matches description, update status/notes.
- Payment/dispatch details may require integration with integrations team later; stub comment but ensure UI slots exist.

## Plan of Action
1. Claim directories: `apps/admin/app/(dashboard)/redemption`, `apps/admin/components/redemption`, `apps/admin/lib/api/redemptions.ts`.
2. Extend API client with redemption helpers:
   - `getRewardDetail(rewardId)` hitting `/api/catalog/:id`.
   - `createRedemption(payload)` posting to `/api/redemptions`.
   - `getMyRedemptions` for quick refresh of history or to update context.
3. Create hooks using React Query (if available) or fallback to SWR:
   - `useRewardDetail(rewardId)`
   - `useRedeemReward()` mutation with optimistic update of balance/history caches.
4. Build UI components in `components/redemption`:
   - `RedemptionHeader` showing reward info, partner badge, points cost.
   - `QuantitySelector` (stepper) enforcing min/max per rules.
   - `RedemptionConfirmDialog` (shadcn Dialog) summarizing totals, dispatch options.
   - `RedemptionSuccessCard` displaying confirmation, dispatch instructions, CTA back to catalog.
   - `RedemptionErrorNotice` for API errors.
5. Implement page structure:
   - Server component fetches reward detail (via `generateMetadata`).
   - Client component handles form state, interacts with mutation, shows toasts.
   - After success, refresh ledger summary (invalidate query) and redirect to `/dashboard/history` or show inline success depending on PRD; choose approach and document decision.
6. Integrate toast notifications via `sonner` or shadcn `useToast` (should be configured by scaffold worker).
7. Update dashboard list to link to `/dashboard/redemption/[id]` (coordinate with dashboard worker via question if needed, or update relevant component yourself if not claimed).
8. Tests: add integration test for redemption flow with msw to mock API responses or provide manual test log.
9. Update shared context: mark `redemption-modal`, `RedemptionSuccessCard`, etc., as implemented with notes on states; if new decisions (e.g., optimistic updates), register in `tech-decisions.json`.
10. Notifications + progress JSON updates; release claims when done.

## Definition of Done
- `/app/(dashboard)/redemption/[id]/page.tsx` renders reward detail, allows quantity selection, and submits redemption using backend API handling success/error states.
- Mutation handles loading, error, and success states with user feedback (dialog + toast) and updates cached balance/history.
- Supporting components exist with stories/tests or documented manual verification; entries recorded in shared context.
- Flow respects business rules (quantity limits, dispatch info). Questions raised if information missing.
- Lint/typecheck/test pass; completion notification emitted; claims released.

## Deliverables
- `apps/admin/app/(dashboard)/redemption/[id]/page.tsx`, `loading.tsx`, optional `error.tsx`.
- `apps/admin/components/redemption/*` (header, dialog, success states, quantity selector).
- `apps/admin/lib/api/redemptions.ts`, `hooks/use-redemption.ts` (or similar) using chosen data layer.
- Shared-context updates (`components.json`, `tech-decisions.json`) reflecting implemented redemption UI.

## Sync Loop Reminder
- Maintain ≤2 min CBP loop: update progress JSON, answer coordination questions, emit notifications for milestones and blockers.
