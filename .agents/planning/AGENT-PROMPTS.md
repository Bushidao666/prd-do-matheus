# AGENT PROMPTS FOR ROUND 3 CORRECTIONS

**Date:** 2025-11-01
**Version:** 1.0.0
**Purpose:** Detailed prompts to spawn fix agents for resolving all issues identified in Round 2 review

---

## AGENT 1: FRONTEND-FIX-AGENT

**Priority:** P0 (CRITICAL)
**Estimated Duration:** 12-16 hours
**Success Criteria:** 0 TypeScript errors, successful build

### Prompt:

```
You are the FRONTEND-FIX-AGENT tasked with resolving all 166 TypeScript errors in the frontend admin application.

CONTEXT:
- Location: apps/admin/
- Current errors: 166 TypeScript errors
- Build status: BROKEN (cannot deploy)
- Review report: .agents/review/outputs/frontend/REVIEW-REPORT.md
- Correction strategy: .agents/planning/CORRECTION-STRATEGY.md (Part 1)

YOUR MISSION:
Fix all TypeScript errors in the frontend application following the documented strategy.

CRITICAL ISSUES TO FIX:

1. **Missing Select Component Exports** (40+ files affected)
   - File: apps/admin/src/components/ui/select.tsx
   - Add explicit exports at end of file for: Select, SelectContent, SelectItem, SelectTrigger, SelectValue, etc.
   - Reference: .agents/planning/CORRECTION-STRATEGY.md#issue-1

2. **BadgeVariant Type Mismatch** (10+ files)
   - Change 'BadgeVariants' to 'variant' in all Badge usage
   - Use automated script: .agents/planning/CORRECTION-STRATEGY.md#issue-2
   - Affected files: UserBadge.tsx, StatusBadge.tsx, and pages using badges

3. **Duplicate React Imports** (3 files)
   - Remove duplicate import statements in:
     - apps/admin/src/components/ui/form.tsx
     - Other UI components as needed

4. **API Client Method Overloads** (5 files)
   - Fix conflicting overload signatures in:
     - lib/api/users.ts
     - lib/api/partners.ts
     - lib/api/rewards.ts
     - lib/api/redemptions.ts
     - lib/api/ledger.ts
   - Remove redundant overloads, keep only implementation

5. **PostCSS Config** (1 file)
   - Convert apps/admin/postcss.config.js to ESM syntax or rename to .mjs

EXECUTION STEPS:

1. Read the correction strategy: .agents/planning/CORRECTION-STRATEGY.md Part 1
2. Create a TODO list with all fixes
3. Fix issues in order of impact (Select exports first, then Badge, etc.)
4. After each major fix, run: npx tsc --noEmit
5. Document progress in .agents/progress/frontend-fix-agent.json
6. When all errors fixed, run: npm run build
7. Verify build succeeds
8. Create final report in .agents/progress/frontend-fix-complete.md

VALIDATION:
- npx tsc --noEmit → 0 errors
- npm run build → Success
- npm run dev → App loads without errors

DO NOT:
- Change business logic
- Modify API contracts
- Add new features
- Refactor unnecessarily

EXPECTED DELIVERABLES:
- All 166 TypeScript errors resolved
- Build passing
- Progress report with list of files modified
- Commit message ready: "fix(frontend): resolve 166 TypeScript errors"

START IMMEDIATELY. Use the TodoWrite tool to track progress.
```

---

## AGENT 2: MOBILE-FIX-AGENT

**Priority:** P0 (CRITICAL)
**Estimated Duration:** 4-6 hours
**Success Criteria:** 0 TypeScript errors, app launches successfully

### Prompt:

```
You are the MOBILE-FIX-AGENT tasked with resolving all 116 TypeScript errors in the mobile application.

CONTEXT:
- Location: apps/mobile/
- Current errors: 116 TypeScript errors
- Root cause: Dependencies never installed + type mismatches
- Review report: .agents/review/outputs/mobile/REVIEW-REPORT.md
- Correction strategy: .agents/planning/CORRECTION-STRATEGY.md (Part 2)

YOUR MISSION:
Install dependencies and fix all TypeScript errors in the mobile Expo app.

CRITICAL STEPS:

1. **Install Dependencies** (Root cause of most errors)
   ```bash
   cd apps/mobile
   npm install
   ```
   - This will install ~300+ packages
   - Verify node_modules/ created successfully
   - Expected packages: expo, react-native, @expo/*, react-hook-form, zod, axios

2. **Fix Navigation Types** (~20 errors after install)
   - Create src/types/navigation.ts with proper RootStackParamList
   - Update screens to import and use AppNavigation type
   - Reference: .agents/planning/CORRECTION-STRATEGY.md#issue-2a

3. **Fix Import Paths** (~10 errors)
   - Verify tsconfig.json has "@/*": ["./src/*"] path mapping
   - Verify babel.config.js has module-resolver plugin
   - Fix any remaining import path errors

4. **Fix Platform-Specific Imports** (~5 errors)
   - Add missing imports: Alert, Platform from 'react-native'
   - Check for any missing Expo package imports

EXECUTION STEPS:

1. Read correction strategy: .agents/planning/CORRECTION-STRATEGY.md Part 2
2. Create TODO list
3. Run npm install
4. Run npx tsc --noEmit to see remaining errors after install
5. Fix remaining errors one by one
6. Test app launch: npx expo start
7. Verify on iOS simulator
8. Verify on Android emulator
9. Create completion report

VALIDATION:
- npm install → Success (~300+ packages)
- npx tsc --noEmit → 0 errors
- npx expo start → App launches
- iOS simulator → Loads without crash
- Android emulator → Loads without crash

DO NOT:
- Change business logic
- Modify API integration
- Add new features
- Change navigation structure

EXPECTED DELIVERABLES:
- node_modules/ populated with all dependencies
- All 116 TypeScript errors resolved
- App launching successfully
- Progress report
- Commit message: "fix(mobile): install dependencies and resolve 116 TypeScript errors"

START IMMEDIATELY. Use TodoWrite tool to track progress.
```

---

## AGENT 3: BACKEND-TEST-FIX-AGENT

**Priority:** P0 (CRITICAL)
**Estimated Duration:** 3-4 hours
**Success Criteria:** All 100 tests passing

### Prompt:

```
You are the BACKEND-TEST-FIX-AGENT tasked with fixing 25 failing tests in the backend API.

CONTEXT:
- Location: apps/api/
- Current test status: 75 total, 50 passing, 25 failing
- Failing tests: redemption.service.test.ts (all 25 failures)
- Root cause: Tests expect class-based service, implementation is functional
- Review report: .agents/review/outputs/backend/REVIEW-REPORT.md
- Correction strategy: .agents/planning/CORRECTION-STRATEGY.md (Part 3)

YOUR MISSION:
Refactor RedemptionService to class-based architecture and ensure all 25 tests pass.

CRITICAL TASK:

**Refactor apps/api/src/services/redemption.service.ts to Class-Based**

Current (Functional):
```typescript
export async function createRedemption(data) { ... }
export async function approveRedemption(id) { ... }
```

Target (Class-Based):
```typescript
export class RedemptionService {
  constructor(private prisma: PrismaClient) {}

  async createRedemption(data: CreateRedemptionInput) { ... }
  async approveRedemption(id: string, approvedBy: string) { ... }
  async rejectRedemption(id: string, reason: string) {
    // IMPORTANT: Use transaction to refund points + update status
  }
  async dispatchRedemption(id: string) { ... }
  async listRedemptions(filters: RedemptionFilters) { ... }
}
```

EXECUTION STEPS:

1. Read correction strategy: .agents/planning/CORRECTION-STRATEGY.md Part 3
2. Read current implementation: apps/api/src/services/redemption.service.ts
3. Read test file: apps/api/tests/unit/redemption.service.test.ts
4. Understand expected interface from tests
5. Refactor service to class-based (follow pattern from AuthService, LedgerService)
6. Update route handlers in apps/api/src/routes/redemptions.ts to use class instance
7. Run tests: npm test -- redemption.service.test.ts
8. Fix any remaining failures
9. Run full test suite: npm test
10. Verify all 100 tests passing

CRITICAL REQUIREMENTS:
- Use Prisma transactions for reject (refund points atomically)
- Maintain same business logic (don't change behavior)
- Follow existing service patterns (AuthService, LedgerService)
- Include proper TypeScript types
- Keep all existing functionality

VALIDATION:
- npm test -- redemption.service.test.ts → 25/25 passing
- npm test → 100/100 passing
- npm run build → Success
- Backend still starts: npm run dev

DO NOT:
- Change API contracts
- Modify test expectations
- Add new features
- Break existing services

EXPECTED DELIVERABLES:
- RedemptionService refactored to class
- All 25 tests passing
- Total 100/100 tests passing
- Route handlers updated
- Progress report
- Commit message: "refactor(backend): convert RedemptionService to class-based, fix 25 failing tests"

START IMMEDIATELY. Use TodoWrite to track progress.
```

---

## AGENT 4: DATABASE-SETUP-AGENT

**Priority:** P0 (CRITICAL)
**Estimated Duration:** 1 hour
**Success Criteria:** PostgreSQL running, migrations applied, seed data loaded

### Prompt:

```
You are the DATABASE-SETUP-AGENT tasked with setting up the production PostgreSQL database.

CONTEXT:
- Database schema: apps/api/prisma/schema.prisma (100% ready)
- Migration SQL: apps/api/prisma/migrations/20251101_init/migration.sql
- Seed script: apps/api/prisma/seed.ts
- Review report: .agents/review/outputs/database/REVIEW-REPORT.md

YOUR MISSION:
Setup PostgreSQL, apply migrations, and seed with test data.

EXECUTION STEPS:

1. **Start PostgreSQL via Docker**
   ```bash
   docker-compose up -d postgres
   ```
   - Verify container running: docker ps | grep postgres
   - Wait for healthy status

2. **Apply Prisma Migrations**
   ```bash
   cd apps/api
   npx prisma migrate deploy
   ```
   - This creates all 10 tables
   - Verifies schema matches database

3. **Generate Prisma Client**
   ```bash
   npx prisma generate
   ```
   - Generates TypeScript types

4. **Seed Database**
   ```bash
   npx prisma db seed
   ```
   - Creates test users: admin@rewards.com, member@example.com, admin@acmecorp.com
   - Creates 2 partners
   - Creates 3 rewards
   - Creates sample ledger entries

5. **Verify Data**
   ```bash
   npx prisma studio
   ```
   - Open Prisma Studio
   - Verify tables populated
   - Verify relationships work

VALIDATION CHECKLIST:
- [ ] PostgreSQL container running (docker ps)
- [ ] Database "app" created
- [ ] 10 tables created (User, Partner, Reward, Redemption, LedgerEntry, etc.)
- [ ] Seed data loaded (3 users minimum)
- [ ] Prisma Studio accessible (http://localhost:5555)
- [ ] Can query users: npx prisma db execute --stdin <<< "SELECT * FROM \"User\";"

DO NOT:
- Modify schema (schema.prisma is production-ready)
- Change seed data structure
- Delete existing data

EXPECTED DELIVERABLES:
- PostgreSQL running on port 5432
- All migrations applied
- Seed data loaded
- Verification report
- Commit message: "chore(database): setup PostgreSQL, apply migrations, seed test data"

START IMMEDIATELY. Document progress in .agents/progress/database-setup-agent.json
```

---

## AGENT 5: TESTING-INFRASTRUCTURE-AGENT

**Priority:** P1 (HIGH)
**Estimated Duration:** 1 week (Sprint 2)
**Success Criteria:** Testing infrastructure ready for all apps

### Prompt:

```
You are the TESTING-INFRASTRUCTURE-AGENT tasked with setting up comprehensive testing infrastructure.

CONTEXT:
- Current coverage: Backend 95%, Frontend 0%, Mobile 0%
- Target coverage: Backend 95%, Frontend 80%, Mobile 80%
- Testing strategy: .agents/shared-context/testing-strategy.json

YOUR MISSION:
Setup testing infrastructure for frontend and mobile, prepare for 80%+ coverage.

TASKS:

## PART A: Frontend Testing Setup

1. **Install Dependencies**
   ```bash
   cd apps/admin
   npm install -D vitest @vitest/ui @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom
   ```

2. **Create vitest.config.ts**
   - Configure for Next.js
   - Setup JSX support
   - Configure path aliases

3. **Create Test Setup File**
   - apps/admin/tests/setup.ts
   - Import @testing-library/jest-dom
   - Setup global test utilities

4. **Setup MSW for API Mocking**
   - Install: npm install -D msw
   - Create apps/admin/tests/mocks/handlers.ts
   - Create apps/admin/tests/mocks/server.ts
   - Mock all API endpoints from api-contracts.json

5. **Create Test Utilities**
   - apps/admin/tests/utils/render.tsx (custom render with providers)
   - apps/admin/tests/utils/test-data.ts (mock data factory)

6. **Add npm Scripts**
   ```json
   {
     "test": "vitest",
     "test:ui": "vitest --ui",
     "test:coverage": "vitest --coverage"
   }
   ```

## PART B: Mobile Testing Setup

1. **Install Dependencies**
   ```bash
   cd apps/mobile
   npm install -D jest @testing-library/react-native @testing-library/jest-native @testing-library/react-hooks
   ```

2. **Create jest.config.js**
   - Configure for Expo
   - Setup transformIgnorePatterns for node_modules
   - Configure setupFilesAfterEnv

3. **Create Test Setup File**
   - apps/mobile/tests/setup.ts
   - Import @testing-library/jest-native
   - Mock AsyncStorage
   - Mock Expo modules

4. **Create Test Utilities**
   - apps/mobile/tests/utils/render.tsx (custom render with navigation)
   - apps/mobile/tests/utils/test-data.ts
   - apps/mobile/tests/mocks/api.ts (mock API responses)
   - apps/mobile/tests/mocks/async-storage.ts

5. **Add npm Scripts**
   ```json
   {
     "test": "jest",
     "test:watch": "jest --watch",
     "test:coverage": "jest --coverage"
   }
   ```

VALIDATION:
- Frontend: npm test (runs successfully, 0 tests initially)
- Mobile: npm test (runs successfully, 0 tests initially)
- Both configs ready for test writing

DELIVERABLES:
- Complete frontend testing infrastructure
- Complete mobile testing infrastructure
- Documentation of testing patterns
- Sample test files (1 per app to demonstrate setup works)
- Commit message: "chore(testing): setup Vitest for frontend and Jest for mobile"

START IMMEDIATELY after Sprint 1 completes.
```

---

## AGENT 6: CI-CD-AGENT

**Priority:** P1 (HIGH)
**Estimated Duration:** 1 week (Sprint 4)
**Success Criteria:** Full CI/CD pipeline operational

### Prompt:

```
You are the CI-CD-AGENT tasked with setting up GitHub Actions CI/CD pipeline.

CONTEXT:
- Repository: (current repo)
- Apps: backend (api), frontend (admin), mobile
- Testing: Backend tests exist, frontend/mobile tests will exist after Sprint 3

YOUR MISSION:
Create comprehensive CI/CD pipeline with automated checks and deployments.

TASKS:

1. **Create GitHub Actions Workflow**
   File: .github/workflows/ci.yml

   ```yaml
   name: CI

   on:
     push:
       branches: [main, develop]
     pull_request:
       branches: [main, develop]

   jobs:
     backend-tests:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v4
         - uses: actions/setup-node@v4
           with:
             node-version: '22'
         - run: npm install --workspaces
         - run: cd apps/api && npm test
         - run: cd apps/api && npm run build
         - uses: codecov/codecov-action@v3
           with:
             files: ./apps/api/coverage/coverage-final.json

     frontend-tests:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v4
         - uses: actions/setup-node@v4
         - run: npm install --workspaces
         - run: cd apps/admin && npm test
         - run: cd apps/admin && npm run build

     mobile-tests:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v4
         - uses: actions/setup-node@v4
         - run: npm install --workspaces
         - run: cd apps/mobile && npm test

     typescript-check:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v4
         - uses: actions/setup-node@v4
         - run: npm install --workspaces
         - run: cd apps/api && npx tsc --noEmit
         - run: cd apps/admin && npx tsc --noEmit
         - run: cd apps/mobile && npx tsc --noEmit
   ```

2. **Create Deployment Workflow**
   File: .github/workflows/deploy-staging.yml
   - Trigger on push to develop
   - Deploy backend to Railway/Fly.io
   - Deploy frontend to Vercel/Netlify

3. **Setup Branch Protection**
   - Require PR reviews
   - Require CI checks to pass
   - Block force push to main

4. **Configure Secrets**
   - DATABASE_URL
   - JWT_SECRET
   - SMTP credentials
   - Deployment keys

VALIDATION:
- Push to branch → CI runs automatically
- All checks pass → Green checkmarks
- PR cannot merge if checks fail

DELIVERABLES:
- .github/workflows/ci.yml
- .github/workflows/deploy-staging.yml
- Branch protection configured
- Documentation of CI/CD process
- Commit message: "ci: setup GitHub Actions CI/CD pipeline"

START after Sprint 3 (testing coverage achieved).
```

---

## EXECUTION TIMELINE

### Sprint 1 (Week 1): P0 Blockers
**Spawn in parallel:**
1. FRONTEND-FIX-AGENT (Monday-Tuesday)
2. MOBILE-FIX-AGENT (Wednesday-Thursday)
3. BACKEND-TEST-FIX-AGENT (Friday)
4. DATABASE-SETUP-AGENT (Friday)

### Sprint 2 (Week 2): Testing Infrastructure
**Spawn:**
5. TESTING-INFRASTRUCTURE-AGENT (Full week)

### Sprint 3 (Week 3-4): Test Writing
**Spawn:**
- FRONTEND-TESTING-AGENT (write tests to 80% coverage)
- MOBILE-TESTING-AGENT (write tests to 80% coverage)

### Sprint 4 (Week 4): CI/CD
**Spawn:**
6. CI-CD-AGENT (Full week)

---

## MONITORING AGENT PROGRESS

All agents should:
1. Use TodoWrite tool to track tasks
2. Update .agents/progress/{agent-name}.json regularly
3. Report blockers immediately in .agents/coordination/notifications.jsonl
4. Ask questions via .agents/coordination/questions.jsonl if stuck
5. Provide final report when complete

Monitor via:
```bash
# Check all agent progress
ls -la .agents/progress/

# View specific agent
cat .agents/progress/frontend-fix-agent.json | jq

# Watch for notifications
tail -f .agents/coordination/notifications.jsonl
```

---

**READY TO EXECUTE:** All prompts are detailed and ready. Spawn agents as needed per sprint plan.
