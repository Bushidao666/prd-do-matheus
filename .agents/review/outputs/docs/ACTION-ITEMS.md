# Action Items - Code Review Round 2
**Data:** 2025-11-01T12:30:00-03:00
**Total Items:** 43
**Status:** 0/43 Complete

---

## Must Fix (Bloqueadores) - P0

### Frontend Critical Fixes

- [ ] **FIX-001:** Export Select component parts from shadcn/ui
  - **File:** `apps/admin/components/ui/select.tsx`
  - **Action:** Add exports for SelectContent, SelectItem, SelectTrigger, SelectValue
  - **Effort:** 5 minutes
  - **Impact:** Fixes 60+ files
  - **Assignee:** Frontend Agent

- [ ] **FIX-002:** Fix BadgeVariant type definition
  - **File:** `apps/admin/components/ui/badge.tsx`
  - **Action:** Add "secondary" and "outline" to BadgeVariant type
  - **Effort:** 5 minutes
  - **Impact:** Fixes 10+ files
  - **Assignee:** Frontend Agent

- [ ] **FIX-003:** Fix module resolution for @admin/lib/utils/cn
  - **Files:** All components/ui/*.tsx files
  - **Action:** Replace `@admin/lib/utils/cn` with `@/lib/utils`
  - **Effort:** 15 minutes (find & replace)
  - **Impact:** Fixes 6 files
  - **Assignee:** Frontend Agent

- [ ] **FIX-004:** Remove duplicate React import
  - **File:** `apps/admin/components/ui/form.tsx`
  - **Action:** Remove one of the duplicate React imports (line 3 or 12)
  - **Effort:** 1 minute
  - **Impact:** Fixes 1 critical error
  - **Assignee:** Frontend Agent

- [ ] **FIX-005:** Resolve API client method conflicts
  - **File:** `apps/admin/lib/api/client.ts`
  - **Action:** Consolidate duplicate apiRequest implementations (lines 177, 226)
  - **Effort:** 30 minutes
  - **Impact:** Fixes API client usage
  - **Assignee:** Frontend Agent

- [ ] **FIX-006:** Fix ThemeProvider import
  - **File:** `apps/admin/components/providers/theme-provider.tsx`
  - **Action:** Use correct type from next-themes or create local interface
  - **Effort:** 10 minutes
  - **Impact:** Fixes 1 error
  - **Assignee:** Frontend Agent

### Mobile Critical Fixes

- [ ] **FIX-007:** Install Expo and React Native dependencies
  - **Path:** `apps/mobile/`
  - **Action:**
    ```bash
    cd apps/mobile
    npm install expo expo-router react-native @expo/vector-icons expo-status-bar expo-constants expo-linear-gradient @react-native-async-storage/async-storage
    ```
  - **Effort:** 5 minutes + install time
  - **Impact:** Fixes 50+ import errors
  - **Assignee:** Mobile Agent

- [ ] **FIX-008:** Fix Expo tsconfig
  - **File:** `apps/mobile/tsconfig.json`
  - **Action:** Run `npx expo install --fix` to setup correct tsconfig
  - **Effort:** 2 minutes
  - **Impact:** Fixes TypeScript configuration
  - **Assignee:** Mobile Agent

- [ ] **FIX-009:** Fix Input component props
  - **Files:** All mobile screens using Input
  - **Action:** Remove 'placeholder' prop or update Input component to accept it
  - **Effort:** 30 minutes
  - **Impact:** Fixes 15+ errors
  - **Assignee:** Mobile Agent

- [ ] **FIX-010:** Fix Button component props
  - **Files:** All mobile screens using Button
  - **Action:** Add 'style', 'disabled' to ButtonProps interface
  - **Effort:** 15 minutes
  - **Impact:** Fixes 10+ errors
  - **Assignee:** Mobile Agent

### Build & Infrastructure

- [ ] **FIX-011:** Run npm install in all workspaces
  - **Action:**
    ```bash
    npm install
    cd apps/api && npm install
    cd ../admin && npm install
    cd ../mobile && npm install
    ```
  - **Effort:** 10 minutes + install time
  - **Impact:** Ensures all dependencies are present
  - **Assignee:** DevOps Agent

- [ ] **FIX-012:** Verify TypeScript compilation after fixes
  - **Action:** Run `npm run typecheck` in all workspaces
  - **Effort:** 5 minutes
  - **Impact:** Validates all fixes
  - **Assignee:** QA Agent

---

## Should Fix (Alta prioridade) - P1

### Testing

- [ ] **TEST-001:** Add frontend unit tests
  - **Path:** `apps/admin/`
  - **Action:** Create test files for critical components
  - **Effort:** 2-3 days
  - **Target:** 80% coverage
  - **Assignee:** QA Agent

- [ ] **TEST-002:** Add mobile unit tests
  - **Path:** `apps/mobile/`
  - **Action:** Setup Jest/Testing Library, write tests
  - **Effort:** 2-3 days
  - **Target:** 80% coverage
  - **Assignee:** QA Agent

- [ ] **TEST-003:** Add integration tests for API
  - **Path:** `apps/api/`
  - **Action:** Create integration tests for all routes
  - **Effort:** 3-4 days
  - **Target:** All endpoints covered
  - **Assignee:** Backend Agent

- [ ] **TEST-004:** Add E2E tests (Playwright)
  - **Path:** Project root
  - **Action:** Setup Playwright, write critical flow tests
  - **Effort:** 3-4 days
  - **Target:** Login, create user, redemption flow
  - **Assignee:** QA Agent

### Code Quality

- [ ] **QUAL-001:** Add ESLint and fix warnings
  - **Action:** Configure ESLint, fix all warnings
  - **Effort:** 1 day
  - **Impact:** Better code quality
  - **Assignee:** Frontend Agent

- [ ] **QUAL-002:** Add Prettier and format all code
  - **Action:** Setup Prettier, format codebase
  - **Effort:** 2 hours
  - **Impact:** Consistent formatting
  - **Assignee:** DevOps Agent

- [ ] **QUAL-003:** Enable TypeScript strict mode
  - **Files:** All tsconfig.json files
  - **Action:** Set "strict": true, fix resulting errors
  - **Effort:** 2-3 days
  - **Impact:** Better type safety
  - **Assignee:** Full Stack Agent

- [ ] **QUAL-004:** Add proper undefined checks
  - **Files:** All files with potential undefined access
  - **Action:** Add optional chaining or null checks
  - **Effort:** 1 day
  - **Impact:** Prevent runtime errors
  - **Assignee:** Frontend Agent

- [ ] **QUAL-005:** Remove all implicit 'any' types
  - **Files:** Multiple files
  - **Action:** Add explicit types to all parameters
  - **Effort:** 1 day
  - **Impact:** Better type safety
  - **Assignee:** Full Stack Agent

### Documentation

- [ ] **DOC-001:** Add Swagger/OpenAPI documentation
  - **Path:** `apps/api/`
  - **Action:** Install swagger-jsdoc, document all endpoints
  - **Effort:** 2-3 days
  - **Impact:** API documentation
  - **Assignee:** Backend Agent

- [ ] **DOC-002:** Create setup documentation
  - **File:** `docs/SETUP.md`
  - **Action:** Document installation, configuration, running
  - **Effort:** 4 hours
  - **Impact:** Easier onboarding
  - **Assignee:** Documentation Agent

- [ ] **DOC-003:** Create architecture documentation
  - **File:** `docs/ARCHITECTURE.md`
  - **Action:** Document system design, data flow, patterns
  - **Effort:** 1 day
  - **Impact:** Better understanding
  - **Assignee:** Documentation Agent

- [ ] **DOC-004:** Create deployment guide
  - **File:** `docs/DEPLOYMENT.md`
  - **Action:** Document deployment process, env vars, scaling
  - **Effort:** 4 hours
  - **Impact:** Production readiness
  - **Assignee:** DevOps Agent

### Infrastructure

- [ ] **INFRA-001:** Setup CI/CD pipeline
  - **File:** `.github/workflows/ci.yml`
  - **Action:** Create GitHub Actions workflow for tests, build, deploy
  - **Effort:** 1 day
  - **Impact:** Automated quality checks
  - **Assignee:** DevOps Agent

- [ ] **INFRA-002:** Add error tracking (Sentry)
  - **Action:** Install Sentry, configure for all apps
  - **Effort:** 4 hours
  - **Impact:** Error monitoring
  - **Assignee:** DevOps Agent

- [ ] **INFRA-003:** Add logging service
  - **Action:** Setup structured logging, log aggregation
  - **Effort:** 1 day
  - **Impact:** Better debugging
  - **Assignee:** DevOps Agent

- [ ] **INFRA-004:** Configure monitoring/alerting
  - **Action:** Setup health checks, alerts for critical metrics
  - **Effort:** 1 day
  - **Impact:** Production monitoring
  - **Assignee:** DevOps Agent

---

## Nice to Have (Baixa prioridade) - P2

### Performance

- [ ] **PERF-001:** Add bundle size optimization
  - **Path:** `apps/admin/`
  - **Action:** Analyze bundle, code split, lazy load
  - **Effort:** 2 days
  - **Impact:** Faster load times
  - **Assignee:** Frontend Agent

- [ ] **PERF-002:** Add image optimization
  - **Action:** Use Next.js Image, WebP format
  - **Effort:** 1 day
  - **Impact:** Faster page loads
  - **Assignee:** Frontend Agent

- [ ] **PERF-003:** Add database query optimization
  - **Path:** `apps/api/`
  - **Action:** Review queries, add missing indexes
  - **Effort:** 1 day
  - **Impact:** Faster API responses
  - **Assignee:** Backend Agent

### Features

- [ ] **FEAT-001:** Implement forgot password flow
  - **Status:** API implemented, needs UI
  - **Effort:** 1 day
  - **Impact:** User convenience
  - **Assignee:** Full Stack Agent

- [ ] **FEAT-002:** Add CRUD forms for admin
  - **Files:** User/Partner/Reward create/edit dialogs
  - **Effort:** 1 week
  - **Impact:** Complete admin functionality
  - **Assignee:** Frontend Agent

- [ ] **FEAT-003:** Add bulk import UI
  - **Path:** `apps/admin/`
  - **Effort:** 3-4 days
  - **Impact:** Easy data import
  - **Assignee:** Frontend Agent

- [ ] **FEAT-004:** Add redemption approval UI
  - **Path:** `apps/admin/`
  - **Effort:** 2-3 days
  - **Impact:** Complete redemption workflow
  - **Assignee:** Frontend Agent

- [ ] **FEAT-005:** Add manual points adjustment UI
  - **Path:** `apps/admin/`
  - **Effort:** 1-2 days
  - **Impact:** Admin can adjust points
  - **Assignee:** Frontend Agent

### Security

- [ ] **SEC-001:** Add security scanning (Snyk/Dependabot)
  - **Action:** Configure automated dependency scanning
  - **Effort:** 2 hours
  - **Impact:** Vulnerability detection
  - **Assignee:** DevOps Agent

- [ ] **SEC-002:** Add rate limiting
  - **Path:** `apps/api/`
  - **Action:** Implement rate limiting middleware
  - **Effort:** 1 day
  - **Impact:** API protection
  - **Assignee:** Backend Agent

- [ ] **SEC-003:** Add CORS configuration
  - **Path:** `apps/api/`
  - **Action:** Configure proper CORS headers
  - **Effort:** 2 hours
  - **Impact:** Security
  - **Assignee:** Backend Agent

- [ ] **SEC-004:** Add input sanitization
  - **Path:** `apps/api/`
  - **Action:** Add sanitization middleware
  - **Effort:** 1 day
  - **Impact:** XSS prevention
  - **Assignee:** Backend Agent

---

## Progress Tracking

### By Priority
- **P0 (Must Fix):** 0/12 complete (0%)
- **P1 (Should Fix):** 0/20 complete (0%)
- **P2 (Nice to Have):** 0/11 complete (0%)

### By Category
- **Fixes:** 0/12 complete
- **Testing:** 0/4 complete
- **Quality:** 0/5 complete
- **Documentation:** 0/4 complete
- **Infrastructure:** 0/4 complete
- **Performance:** 0/3 complete
- **Features:** 0/5 complete
- **Security:** 0/4 complete

### By Effort
- **Quick (< 1 hour):** 7 items
- **Medium (1-8 hours):** 16 items
- **Large (1-3 days):** 15 items
- **Very Large (> 3 days):** 5 items

---

## Sprint Planning Recommendation

### Sprint 1 (Week 1) - Critical Fixes
**Goal:** Make all code compile and build successfully

- FIX-001 to FIX-012 (All P0 items)
- Estimated: 2-3 days of focused work

### Sprint 2 (Week 2) - Testing & Quality
**Goal:** Add comprehensive testing

- TEST-001 to TEST-004
- QUAL-001 to QUAL-003
- Estimated: 5 days

### Sprint 3 (Week 3) - Infrastructure & Docs
**Goal:** Production readiness

- DOC-001 to DOC-004
- INFRA-001 to INFRA-004
- Estimated: 5 days

### Sprint 4 (Week 4) - Features & Polish
**Goal:** Complete remaining features

- FEAT-001 to FEAT-005
- QUAL-004, QUAL-005
- PERF-001 to PERF-003
- Estimated: 5 days

### Sprint 5 (Week 5) - Security & Final
**Goal:** Security hardening and final polish

- SEC-001 to SEC-004
- Final testing and bug fixes
- Estimated: 3-5 days

---

## Success Criteria

### Definition of Done for Each Item:
- [ ] Code change implemented
- [ ] Tests added/updated
- [ ] Documentation updated
- [ ] Code reviewed
- [ ] TypeScript compiles without errors
- [ ] All tests pass
- [ ] No new ESLint warnings

### Sprint Success Metrics:
- Sprint 1: Zero compilation errors ✅
- Sprint 2: 80%+ test coverage ✅
- Sprint 3: CI/CD pipeline working ✅
- Sprint 4: All MVP features complete ✅
- Sprint 5: Security audit passed ✅

---

## Notes

- **Total Estimated Effort:** ~8-10 weeks for one developer
- **With 2-3 developers:** ~3-4 weeks
- **Critical Path:** FIX-001 to FIX-012 must be done first
- **Blockers:** None currently, all items can be worked in parallel after P0 fixes

## Last Updated
**Date:** 2025-11-01T12:30:00-03:00
**By:** Documentation Agent
**Next Review:** After Sprint 1 completion
