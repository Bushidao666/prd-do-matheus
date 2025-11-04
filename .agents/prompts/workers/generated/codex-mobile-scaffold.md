# Worker codex-mobile-scaffold

## Objective
- Scaffold `apps/mobile` as an Expo (React Native) application using TypeScript and Expo Router within the existing npm workspace.
- Establish base configuration: workspace `package.json`, Expo config, Metro/Babel settings, lint/test scripts, React Query + Session providers, navigation layout groups, and placeholder screens to unblock downstream workers.
- Ensure the workspace runs with `npm run dev --workspace apps/mobile`, passes `npm run lint --workspace apps/mobile` and `npm run test --workspace apps/mobile`, and documents how to use it.

## Context
- Monorepo managed via npm workspaces (`package.json` at repo root). Node 22 per engines.
- Current state: `apps/mobile` only has `README.md` placeholder and empty `src/` folder.
- PRD (programa de fidelidade sustentável) requires mobile app for login, dashboard (saldo, histórico, catálogo) and resgate.
- Tech decisions (`.agents/shared-context/tech-decisions.json`): mobile stack = React Native + Expo Router + TypeScript, JWT tokens stored with Expo SecureStore, React Query for data fetching.
- Backend contracts (`.agents/shared-context/api-contracts.json`) define endpoints to integrate later: `/api/auth/login`, `/api/auth/register`, `/api/auth/refresh`, `/api/auth/logout`, `/api/users/:id/balance`, `/api/users/:id/ledger`, `/api/redemptions`, `/api/redemptions/me`, `/api/rewards` (awaiting clarification on MEMBER access).
- Shared components registry (`.agents/shared-context/components.json`) tracks reusable UI; add new mobile primitives/providers as they are introduced.
- Prompt CBP: poll coordination JSONLs every ≤2 min, update `.agents/progress/codex-mobile-scaffold.json`, send notifications for progress/blocker/completion, claim resources before modifying them, release claims afterwards.

## Constraints & Notes
- Prefer manual scaffolding (no network assumptions). Create files directly if `npx expo` is unavailable.
- Use Expo Router (v3+) with `app/` directory (group `(auth)` and `(app)` for protected area). Provide placeholder screens but leave business logic for other workers.
- Configure Expo project via `app.config.ts` (or `app.json`) exposing `extra.apiUrl` reading from `process.env.EXPO_PUBLIC_API_URL` and defaulting to `http://localhost:3333`.
- JWT/session handling will be implemented later: expose `SessionProvider` with minimal shape (`session`, `isLoading`, `signIn`, `signOut`, etc.) returning noop placeholders/TODOs.
- Use `@tanstack/react-query` for data fetching context (just initialize provider now).
- Include testing setup with `jest-expo` + testing-library/react-native smoke test for the root component.
- Keep ASCII only. Follow repo linting conventions. Document all added scripts in updated `apps/mobile/README.md`.

## Plan of Action
1. Claim `apps/mobile`: `.agents/claim.sh codex-mobile-scaffold apps/mobile "expo scaffold"` and confirm no overlapping claims.
2. Create/update workspace files:
   - `apps/mobile/package.json` with Expo 51+ (React 18.2), dependencies (`expo`, `expo-router`, `react-native`, `expo-secure-store`, `expo-constants`, `expo-status-bar`, `@tanstack/react-query`, `@react-native-async-storage/async-storage`, `react-native-safe-area-context`, `react-native-reanimated`, `react-native-gesture-handler`) and devDependencies (`typescript`, `@types/react`, `@types/react-native`, `@types/react-test-renderer`, `@testing-library/react-native`, `jest-expo`, `ts-jest`, `babel-jest`, `eslint`, `@react-native/eslint-config`).
   - Scripts: `dev` (`expo start --clear`), `build`, `lint` (`eslint . --ext .ts,.tsx`), `typecheck` (`tsc --noEmit`), `test` (`jest`).
3. Add configuration files: `tsconfig.json` extending root, `tsconfig.app.json` for app sources if helpful, `babel.config.js` with Expo + Expo Router plugin, `app.config.ts`, `.eslintrc.cjs`, `jest.config.js`, `metro.config.js`, `.prettierrc` (match repo style), `.gitignore`.
4. Establish project structure:
   - `app/_layout.tsx` root stack that mounts `SessionProvider`, `QueryClientProvider` (React Query) and chooses between `(auth)` and `(app)` groups using `useSession` placeholder.
   - `app/(auth)/_layout.tsx`, `app/(auth)/sign-in.tsx`, `app/(auth)/sign-up.tsx` with simple placeholder UI referencing TODO (Auth worker will implement forms).
   - `app/(app)/_layout.tsx` configuring bottom tabs (`Tabs`) with routes `dashboard`, `history`, `catalog`. Provide stub screens in `app/(app)/dashboard.tsx`, `history.tsx`, `catalog.tsx` showing placeholder components importing from `src/components`.
   - Reserve stack screen for redemption flow: create `app/(app)/redeem/_layout.tsx` with placeholder `index.tsx` (will be replaced by redeem worker).
5. Add shared code under `src/`:
   - `src/providers/session-provider.tsx` (context + hook with TODOs, persists tokens via SecureStore stub), `src/providers/query-client.tsx` (wrapper around React Query).
   - `src/lib/api-client.ts` factory using `fetch` with base URL from Expo config `Constants.expoConfig.extra.apiUrl` and automatically attaching Authorization header from session (if available).
   - `src/styles/theme.ts` (colors, spacing) and `src/components/ui` placeholders (`Screen`, `Card`, `Typography`, `Button`) to accelerate future workers.
   - `src/hooks/use-session.ts` re-exporting from provider.
6. Update `apps/mobile/README.md` describing setup, scripts, env vars (`EXPO_PUBLIC_API_URL`), SecureStore usage, and directory structure.
7. Create minimal tests: `__tests__/App.test.tsx` ensuring root layout renders loading placeholder; configure jest-expo.
8. Update shared context `components.json` with new mobile components/providers (e.g., `MobileSessionProvider`, `MobileQueryProvider`, `MobileScreen`), noting owners as `codex-mobile-scaffold` and status `planned` or `implemented` depending on completeness.
9. Run `npm run lint --workspace apps/mobile`, `npm run test --workspace apps/mobile`, `npm run typecheck --workspace apps/mobile` (or equivalent). Capture output in progress log; if commands fail due to missing binaries, document reason and ensure files compile via `tsc --noEmit`.
10. Release claim and emit notifications: `progress` updates during work, `completion` when DoD met. Update `.agents/progress/codex-mobile-scaffold.json` with final status.

## Definition of Done
- `apps/mobile` contains a fully configured Expo Router project (configs, scripts, providers, placeholder routes).
- Lint/typecheck/test scripts succeed (or documented if unavoidable). `npm run dev --workspace apps/mobile` is runnable per README.
- Session/Query providers and API client stubs exist with TODO markers for Auth worker.
- Placeholder screens for login/register/dashboard/history/catalog/redeem created and wired to navigation.
- README documents environment variables and dev commands.
- Shared context updated with new mobile components/providers entries.
- Claims released, progress JSON and notifications updated, sync loop respected.

## Deliverables
- `apps/mobile/package.json`, `tsconfig.json`, `babel.config.js`, `app.config.ts`, `.eslintrc.cjs`, `metro.config.js`, `jest.config.js`, `.gitignore`, `.prettierrc`.
- `app/` directory with layouts and placeholder screens.
- `src/providers/*`, `src/lib/api-client.ts`, `src/components/ui/*`, `src/styles/theme.ts`.
- Updated `apps/mobile/README.md` and `.agents/shared-context/components.json`.
- Test file `__tests__/App.test.tsx`.
- Updated `.agents/progress/codex-mobile-scaffold.json` reflecting status `completed` and timestamps; notifications appended (`progress`, `completion`).

## Sync Loop Reminder
- Every ≤2 minutes: update progress JSON heartbeat, check `.agents/coordination/questions.jsonl` for messages addressed to `codex-mobile-scaffold`, respond via `.agents/answer-question.sh`, and emit `progress` notification summarizing current step.
- If blocked (missing expo deps, conflicting claims, unclear API), notify via `notifications.jsonl` with type `blocker` and ping relevant subagent (e.g., `subagent-mobile`).
