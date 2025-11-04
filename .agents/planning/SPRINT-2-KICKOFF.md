# SPRINT 2 - KICKOFF PLAN
## Testing Infrastructure Setup

**Project:** Fidelidade Sustentável - Round 3 Corrections
**Sprint:** 2 of 6
**Focus:** Testing Infrastructure & Initial Coverage
**Duration:** 1 week
**Prerequisites:** ✅ Sprint 1 Complete (90/100 score achieved)

---

## EXECUTIVE SUMMARY

Sprint 2 focuses on establishing comprehensive testing infrastructure for frontend and mobile applications, currently at 0% coverage. The goal is to achieve 40%+ coverage on both platforms by implementing Vitest (frontend) and Jest (mobile) with their respective testing libraries.

### Sprint Goals

| Goal | Target | Priority |
|------|--------|----------|
| Frontend Test Infrastructure | Vitest + React Testing Library | P0 |
| Mobile Test Infrastructure | Jest + React Native Testing Library | P0 |
| Frontend Test Coverage | 40%+ | P0 |
| Mobile Test Coverage | 40%+ | P0 |
| Frontend Tests Written | 60+ tests | P1 |
| Mobile Tests Written | 50+ tests | P1 |
| CI Test Pipeline | Configured | P1 |

---

## CURRENT STATE (POST SPRINT 1)

### Quality Metrics
- **Overall Score:** 90/100
- **Backend:** 95/100 (95% test coverage, 75/75 tests passing)
- **Frontend:** 90/100 (0% test coverage, 0 tests)
- **Mobile:** 90/100 (0% test coverage, 0 tests)
- **TypeScript Errors:** 0 (all resolved)
- **Build Status:** All 3 apps building successfully

### Testing Status
```
Backend:  ████████████████████ 95% (75 tests)
Frontend: ░░░░░░░░░░░░░░░░░░░░  0% (0 tests)  ← Sprint 2 Target
Mobile:   ░░░░░░░░░░░░░░░░░░░░  0% (0 tests)  ← Sprint 2 Target
```

---

## SPRINT 2 OBJECTIVES

### Primary Objectives (P0)

1. **Setup Frontend Testing Infrastructure**
   - Install Vitest + React Testing Library
   - Configure Vitest with Next.js 14
   - Setup test utilities (mocks, helpers, fixtures)
   - Configure coverage reporting

2. **Setup Mobile Testing Infrastructure**
   - Install Jest + React Native Testing Library
   - Configure Jest with Expo
   - Setup test utilities (mocks, helpers, fixtures)
   - Configure coverage reporting

3. **Write Critical Component Tests**
   - Frontend: 60+ component tests
   - Mobile: 50+ component tests
   - Focus on high-impact components first

4. **Achieve Initial Coverage**
   - Frontend: 40%+ coverage
   - Mobile: 40%+ coverage
   - Prioritize critical paths

### Secondary Objectives (P1)

5. **Configure CI Test Pipeline**
   - Add test running to GitHub Actions
   - Fail builds on test failures
   - Report coverage metrics

6. **Create Testing Documentation**
   - Testing best practices guide
   - How to write new tests
   - How to run tests locally

---

## AGENTS TO SPAWN

### Agent 1: FRONTEND-TESTING-SETUP-AGENT
**Model:** Sonnet 4.5
**Duration:** 2-3 hours
**Priority:** P0

**Mission:**
Setup complete testing infrastructure for frontend (apps/admin) using Vitest and React Testing Library, then write 60+ component tests to achieve 40%+ coverage.

**Key Tasks:**
1. Install dependencies (vitest, @testing-library/react, @testing-library/jest-dom, etc.)
2. Create vitest.config.ts with Next.js support
3. Setup test utilities (src/test-utils/, mocks/, fixtures/)
4. Write 60+ component tests prioritizing:
   - UI components (buttons, forms, dialogs)
   - Layout components (app-shell, navigation)
   - Page components (dashboard, users, partners)
5. Achieve 40%+ test coverage
6. Document testing patterns

**Success Criteria:**
- ✅ Vitest running successfully
- ✅ 60+ tests written and passing
- ✅ 40%+ code coverage achieved
- ✅ Zero test failures
- ✅ Documentation complete

**Files to Create:**
- `apps/admin/vitest.config.ts`
- `apps/admin/src/test-utils/index.ts`
- `apps/admin/src/test-utils/mocks.ts`
- `apps/admin/src/test-utils/fixtures.ts`
- `apps/admin/__tests__/components/**/*.test.tsx` (60+ files)
- `apps/admin/TESTING.md`

---

### Agent 2: MOBILE-TESTING-SETUP-AGENT
**Model:** Sonnet 4.5
**Duration:** 2-3 hours
**Priority:** P0

**Mission:**
Setup complete testing infrastructure for mobile (apps/mobile) using Jest and React Native Testing Library, then write 50+ component tests to achieve 40%+ coverage.

**Key Tasks:**
1. Install dependencies (jest, @testing-library/react-native, etc.)
2. Create jest.config.js with Expo support
3. Setup test utilities (test-utils/, mocks/, fixtures/)
4. Write 50+ component tests prioritizing:
   - UI components (buttons, inputs, cards)
   - Screen components (login, catalog, profile)
   - Navigation components
5. Achieve 40%+ test coverage
6. Document testing patterns

**Success Criteria:**
- ✅ Jest running successfully
- ✅ 50+ tests written and passing
- ✅ 40%+ code coverage achieved
- ✅ Zero test failures
- ✅ Documentation complete

**Files to Create:**
- `apps/mobile/jest.config.js`
- `apps/mobile/test-utils/index.ts`
- `apps/mobile/test-utils/mocks.ts`
- `apps/mobile/test-utils/fixtures.ts`
- `apps/mobile/__tests__/components/**/*.test.tsx` (50+ files)
- `apps/mobile/TESTING.md`

---

### Agent 3: CI-TESTING-PIPELINE-AGENT
**Model:** Sonnet 4.5 (can use Haiku for simple config)
**Duration:** 1 hour
**Priority:** P1

**Mission:**
Configure GitHub Actions workflow to run all tests (backend, frontend, mobile) on every PR and fail builds on test failures.

**Key Tasks:**
1. Create `.github/workflows/test.yml`
2. Configure 3 parallel jobs (backend, frontend, mobile)
3. Add coverage reporting
4. Add status badges to README
5. Configure PR checks

**Success Criteria:**
- ✅ Tests run automatically on PR
- ✅ Build fails on test failures
- ✅ Coverage reports generated
- ✅ Status badges working

**Files to Create:**
- `.github/workflows/test.yml`
- `.github/workflows/coverage.yml`
- Updated `README.md` with badges

---

## EXECUTION STRATEGY

### Phase 1: Infrastructure Setup (Day 1-2)
**Agents:** FRONTEND-TESTING-SETUP-AGENT + MOBILE-TESTING-SETUP-AGENT
**Execution:** Parallel

```
FRONTEND-TESTING-SETUP-AGENT           MOBILE-TESTING-SETUP-AGENT
          │                                      │
          ├─ Install dependencies                ├─ Install dependencies
          ├─ Configure Vitest                    ├─ Configure Jest
          ├─ Setup test utilities                ├─ Setup test utilities
          └─ Verify setup works                  └─ Verify setup works
```

**Deliverables:**
- Both test frameworks configured and working
- Test utilities available
- Example tests passing

### Phase 2: Component Testing (Day 3-5)
**Agents:** Continue FRONTEND-TESTING-SETUP-AGENT + MOBILE-TESTING-SETUP-AGENT
**Execution:** Parallel

```
FRONTEND-TESTING-SETUP-AGENT           MOBILE-TESTING-SETUP-AGENT
          │                                      │
          ├─ Write UI component tests            ├─ Write UI component tests
          ├─ Write layout tests                  ├─ Write screen tests
          ├─ Write page tests                    ├─ Write navigation tests
          ├─ Verify 40%+ coverage                ├─ Verify 40%+ coverage
          └─ Document patterns                   └─ Document patterns
```

**Deliverables:**
- 60+ frontend tests written
- 50+ mobile tests written
- 40%+ coverage on both platforms

### Phase 3: CI Integration (Day 6-7)
**Agent:** CI-TESTING-PIPELINE-AGENT
**Execution:** After Phase 2 complete

```
CI-TESTING-PIPELINE-AGENT
          │
          ├─ Create GitHub Actions workflow
          ├─ Configure parallel test jobs
          ├─ Add coverage reporting
          ├─ Add status badges
          └─ Verify PR checks working
```

**Deliverables:**
- CI pipeline configured
- Tests running on every PR
- Coverage reports generated

---

## TESTING PRIORITIES

### Frontend Components to Test (Priority Order)

**High Priority (40+ tests):**
1. UI Components (`components/ui/`)
   - Button, Input, Select, Checkbox
   - Badge, Card, Dialog, Dropdown
   - Form, Label, Table, Tabs

2. Layout Components (`components/layout/`)
   - AppShell, Header, Sidebar, Footer

3. Feature Components (`components/`)
   - Users: UserList, UserCreateDialog, UserEditDialog
   - Partners: PartnerList, PartnerCreateDialog, PartnerEditDialog
   - Rewards: RewardList, RewardCreateDialog, RewardEditDialog
   - Redemptions: RedemptionList, RedemptionDialog

**Medium Priority (20+ tests):**
4. Page Components (`app/`)
   - Dashboard page
   - Users pages (list, detail)
   - Partners pages (list, detail)
   - Rewards pages (list, detail)

### Mobile Components to Test (Priority Order)

**High Priority (30+ tests):**
1. UI Components (`components/ui/`)
   - Button, Input, Card
   - Badge, Checkbox, Switch

2. Screen Components (`screens/`)
   - LoginScreen, RegisterScreen
   - CatalogScreen, RewardDetailScreen
   - ProfileScreen, RedemptionHistoryScreen

3. Navigation Components
   - TabNavigator, StackNavigator
   - DrawerNavigator

**Medium Priority (20+ tests):**
4. Feature Components
   - RewardCard, RewardList
   - UserProfile, PointsDisplay
   - RedemptionItem, TransactionList

---

## SUCCESS METRICS

### Coverage Targets

| Component | Current | Target | Tests Needed |
|-----------|---------|--------|--------------|
| Frontend Components | 0% | 50%+ | 40+ tests |
| Frontend Pages | 0% | 30%+ | 20+ tests |
| Mobile Components | 0% | 50%+ | 30+ tests |
| Mobile Screens | 0% | 30%+ | 20+ tests |
| **Overall Frontend** | **0%** | **40%+** | **60+ tests** |
| **Overall Mobile** | **0%** | **40%+** | **50+ tests** |

### Quality Gates

- ✅ All tests passing (0 failures)
- ✅ 40%+ coverage on frontend
- ✅ 40%+ coverage on mobile
- ✅ CI pipeline configured
- ✅ No TypeScript errors introduced
- ✅ No build failures
- ✅ Documentation complete

---

## RISK ASSESSMENT

### High Risks

1. **Test Writing Takes Longer Than Estimated**
   - **Probability:** HIGH
   - **Impact:** MEDIUM
   - **Mitigation:** Prioritize critical components, defer non-critical tests to Sprint 3

2. **Vitest Configuration Issues with Next.js 14**
   - **Probability:** MEDIUM
   - **Impact:** HIGH
   - **Mitigation:** Use official Next.js testing examples, consult documentation

3. **Jest Configuration Issues with Expo**
   - **Probability:** MEDIUM
   - **Impact:** HIGH
   - **Mitigation:** Use Expo's official Jest preset, follow documentation

### Medium Risks

4. **Mocking Complex Dependencies (Auth, API)**
   - **Probability:** MEDIUM
   - **Impact:** MEDIUM
   - **Mitigation:** Create comprehensive mock utilities upfront

5. **Coverage Reporting Accuracy**
   - **Probability:** LOW
   - **Impact:** LOW
   - **Mitigation:** Verify coverage with manual code review

---

## DEPENDENCIES & PREREQUISITES

### Prerequisites (All Met ✅)
- ✅ Sprint 1 complete (90/100 score)
- ✅ All apps building successfully
- ✅ 0 TypeScript errors
- ✅ Backend tests at 95% coverage (reference implementation)

### External Dependencies
- None (all work is internal)

### Blockers
- None currently

---

## ESTIMATED EFFORT

### Agent Execution Time
- FRONTEND-TESTING-SETUP-AGENT: 2-3 hours
- MOBILE-TESTING-SETUP-AGENT: 2-3 hours
- CI-TESTING-PIPELINE-AGENT: 1 hour
- **Total:** 5-7 hours autonomous execution

### Manual Effort Saved
- Frontend test setup: 4-6 hours
- Mobile test setup: 4-6 hours
- Writing 110+ tests manually: 15-20 hours
- CI configuration: 2-3 hours
- **Total Saved:** 25-35 hours

### ROI
- **Investment:** 5-7 hours (agents)
- **Savings:** 25-35 hours (manual)
- **ROI Ratio:** 3.5-7x return

---

## DELIVERABLES

### Code Artifacts
1. **Frontend Testing Infrastructure**
   - vitest.config.ts
   - Test utilities (mocks, fixtures, helpers)
   - 60+ component tests
   - TESTING.md documentation

2. **Mobile Testing Infrastructure**
   - jest.config.js
   - Test utilities (mocks, fixtures, helpers)
   - 50+ component tests
   - TESTING.md documentation

3. **CI Pipeline**
   - .github/workflows/test.yml
   - .github/workflows/coverage.yml
   - Updated README with badges

### Documentation
1. Frontend testing guide (TESTING.md)
2. Mobile testing guide (TESTING.md)
3. CI/CD documentation
4. Sprint 2 completion report

### Metrics
1. Coverage reports (40%+ on both platforms)
2. Test execution time benchmarks
3. CI pipeline success rate

---

## VALIDATION CHECKLIST

### Frontend Testing ✓
- [ ] Vitest installed and configured
- [ ] React Testing Library working
- [ ] 60+ tests written
- [ ] 40%+ coverage achieved
- [ ] All tests passing
- [ ] Documentation complete
- [ ] No build regressions

### Mobile Testing ✓
- [ ] Jest installed and configured
- [ ] React Native Testing Library working
- [ ] 50+ tests written
- [ ] 40%+ coverage achieved
- [ ] All tests passing
- [ ] Documentation complete
- [ ] No build regressions

### CI Pipeline ✓
- [ ] GitHub Actions workflow created
- [ ] Tests run on every PR
- [ ] Build fails on test failures
- [ ] Coverage reports generated
- [ ] Status badges added to README

---

## NEXT STEPS AFTER SPRINT 2

### Sprint 3: Increase Coverage to 70%
**Duration:** 1 week
**Focus:** Write remaining tests to reach 70%+ coverage

**Tasks:**
1. Write remaining component tests
2. Add integration tests
3. Add E2E tests for critical flows
4. Increase coverage from 40% → 70%

### Sprint 4: CI/CD & Infrastructure
**Duration:** 1 week
**Focus:** Full deployment automation

**Tasks:**
1. Setup automated deployments
2. Configure monitoring (Sentry)
3. Setup logging
4. Create API documentation (Swagger)

---

## AGENT SPAWN COMMANDS

### Ready to Execute (Copy-Paste)

```bash
# Spawn FRONTEND-TESTING-SETUP-AGENT
# Model: Sonnet 4.5
# Mission: Setup Vitest + write 60+ tests → 40%+ coverage
# Duration: 2-3 hours

# Spawn MOBILE-TESTING-SETUP-AGENT
# Model: Sonnet 4.5
# Mission: Setup Jest + write 50+ tests → 40%+ coverage
# Duration: 2-3 hours

# Spawn CI-TESTING-PIPELINE-AGENT (after above complete)
# Model: Sonnet 4.5 or Haiku
# Mission: Configure GitHub Actions test pipeline
# Duration: 1 hour
```

---

## REFERENCES

### Documentation to Provide Agents
1. [SPRINT-1-FINAL-REPORT.md](./.agents/progress/SPRINT-1-FINAL-REPORT.md)
2. [correction-plan.json](./.agents/shared-context/correction-plan.json)
3. [EXECUTION-PLAN.md](./.agents/review/outputs/EXECUTION-PLAN.md)
4. [api-contracts.json](./.agents/shared-context/api-contracts.json)

### External References
1. [Vitest Documentation](https://vitest.dev/)
2. [React Testing Library](https://testing-library.com/react)
3. [Jest Documentation](https://jestjs.io/)
4. [React Native Testing Library](https://callstack.github.io/react-native-testing-library/)
5. [Next.js Testing Guide](https://nextjs.org/docs/testing)
6. [Expo Testing with Jest](https://docs.expo.dev/develop/unit-testing/)

---

## CONCLUSION

Sprint 2 will establish a solid testing foundation for the project, increasing confidence in code quality and enabling safe refactoring. By achieving 40%+ coverage on both frontend and mobile platforms, the project will have:

- ✅ 110+ automated tests
- ✅ CI pipeline catching regressions
- ✅ Testing best practices documented
- ✅ Foundation for Sprint 3 (70%+ coverage)

**Sprint 2 is critical for long-term project maintainability and quality.**

---

**Document Created:** 2025-11-01
**Sprint Status:** READY TO START
**Prerequisites:** ✅ ALL MET
**Blockers:** NONE
