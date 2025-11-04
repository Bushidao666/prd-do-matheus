# Worker codex-mobile-redeem

## Objective
- Implement the reward redemption experience on mobile: confirmation flow, API call, and success receipt with share/contact actions.
- Integrate with backend (`POST /api/redemptions`, `GET /api/redemptions/me`) and keep local caches in sync (balance, history, catalog, redemptions).
- Deliver reusable redemption components/hooks and document them in shared context.

## Context
- Dashboard worker navigates to `/redeem` with reward data (id, name, pointsCost, partner info) via router params.
- Backend contracts (`.agents/shared-context/api-contracts.json`):
  - `POST /api/redemptions` → body `{ rewardId, quantity, notes? }`, response includes `redemption` (status, partner contact, dispatch channel) and `balances { before, after }`.
  - `GET /api/redemptions/me` → list of redemptions for the authenticated user.
- Session/Auth layers already in place. API client attaches bearer token and refresh logic.
- PRD requirement: app must show saldo atualizado, confirmar resgate, e emitir comprovante com dados do parceiro (WhatsApp/e-mail). Backend handles actual dispatch; mobile displays receipt and allows user to share/contact.
- CBP applies: poll coordination JSONLs ≤2 min, update `.agents/progress/codex-mobile-redeem.json`, manage claims, emit notifications.

## Constraints & Notes
- Handle insufficient balance or stock gracefully (show descriptive error, offer back navigation).
- Quantity selector default 1, limit by reward stock if provided. Allow optional notes text area.
- On success, show receipt screen with summary, new balance, partner contact, share action (`Share.share` or Expo Sharing); if using `Linking` for WhatsApp/email, document in integration map.
- Reuse design tokens/primitives (`src/components/ui`). Register any new components (e.g., `RedeemSummaryCard`, `ReceiptCard`) in shared context.
- Ensure React Query caches invalidated after redemption (ledger summary, activities, catalog, redemptions).
- Provide tests for mutation handling and UI states (loading, error, success).

## Plan of Action
1. Claim workspace: `.agents/claim.sh codex-mobile-redeem apps/mobile "redeem flow"`; coordinate if conflicting claims.
2. Inspect dashboard routing (`app/(app)/catalog.tsx`) to confirm params passed when navigating to `/redeem`.
3. Create route structure under `app/(app)/redeem/`:
   - `_layout.tsx` with stack navigator and shared header.
   - `index.tsx` for confirmation screen.
   - `success.tsx` for receipt screen.
   - Accept params via `useLocalSearchParams`; if reward data missing, fetch via `rewards-service.getRewardById`.
4. Implement `src/services/redemption-service.ts` (createRedemption, getMyRedemptions, maybe getById) using API client.
5. Create hooks in `src/hooks/useRedeemReward.ts` and `src/hooks/useRedemptions.ts` leveraging React Query mutation/query with proper keys.
6. Build UI components in `src/components/redeem/`:
   - `RedeemSummaryCard` (reward info, quantity selector, balance impact, notes input).
   - `RedeemConfirmActions` (confirm/cancel buttons with loading state).
   - `ReceiptCard` (redemption id, total points, dispatch channel, partner contact, call-to-action buttons).
   - Optional `RedeemHistoryList` to reuse on success/history screen.
7. Wire confirm screen (`index.tsx`):
   - Use session + ledger summary to show current balance and validate quantity.
   - Trigger mutation on confirm, disable button while loading, handle API errors (insufficient points -> show banner).
   - On success, navigate to `/redeem/success` passing redemption id or data.
8. Implement success screen (`success.tsx`):
   - Fetch redemption detail (from params or query) and show receipt card.
   - Provide actions: share receipt text, copy redemption code, open WhatsApp/email using `Linking` if contact available.
   - CTA buttons to view history (`/history`) or back to catalog.
9. Cache + integration updates:
   - Invalidate relevant queries (`ledger-summary`, `ledger-activities`, `reward-catalog`, `redemptions-me`).
   - If using `Linking` to external schemes, append entry to `.agents/shared-context/integration-map.json` describing WhatsApp/email usage.
   - Update `apps/mobile/README.md` with redemption flow, share behavior, and how backend dispatch works.
   - Update `.agents/shared-context/components.json` with new mobile components (owner `codex-mobile-redeem`).
10. Tests:
    - Mutation hook test covering success + insufficient balance (mock fetch).
    - UI test for confirm screen (ensures buttons disabled while loading and error message shown on failure).
    - Snapshot/interaction test for success screen verifying share/contact buttons rendered per dispatch channel.
11. Run `npm run lint --workspace apps/mobile`, `npm run test --workspace apps/mobile`, `npm run typecheck --workspace apps/mobile`; record results in notifications (or blockers if dependencies missing).
12. Release claim, update `.agents/progress/codex-mobile-redeem.json` (status/timestamp/summary), and send `completion` notification with key outcomes + follow-ups for QA.

## Definition of Done
- Confirm + success routes implemented with accessible UI, proper state handling (loading, error, success) and navigation.
- React Query mutation invalidates caches so dashboard/ledger reflect updated balance immediately after success.
- Receipt screen exposes share/contact actions based on dispatch data and handles absent contact gracefully.
- Shared context (`components.json` and `integration-map.json` if applicable) and README updated to reflect new flow/components.
- Lint/typecheck/tests succeed (or blockers documented), claims released, progress + notifications updated per CBP.

## Deliverables
- Route files under `app/(app)/redeem/` (layout, index, success).
- `src/services/redemption-service.ts`, `src/hooks/useRedeemReward.ts`, `src/hooks/useRedemptions.ts`.
- UI components in `src/components/redeem/*` plus updates to shared primitives if needed.
- Tests covering mutation and screen behavior.
- Documentation updates (`apps/mobile/README.md`, `.agents/shared-context/components.json`, `.agents/shared-context/integration-map.json` when external channels used) and progress JSON.

## Sync Loop Reminder
- Every ≤2 minutes: update progress JSON heartbeat, review coordination JSONLs, answer questions via `.agents/answer-question.sh`, and emit concise `progress` notifications (e.g., “mutation implemented, wiring success screen”).
- Raise `blocker` notification + question if API response deviates from contract or dispatch metadata missing, pausing flow until clarified by backend/subagent-mobile.
