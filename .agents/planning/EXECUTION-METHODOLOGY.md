# METODOLOGIA DE EXECUÇÃO - 3 CAMADAS
## Round 3: Correção de 282 Erros TypeScript + Testes

**Data:** 2025-11-01
**Status Atual:** 58/100 (282 erros TypeScript, 25 testes falhando)
**Meta:** 95/100 (0 erros, 100% testes passando, 80%+ coverage)
**Metodologia:** 3-Layer Claude Code Architecture

---

## 1. DIAGRAMAS TÉCNICOS

### 1.1 Arquitetura de Execução - 3 Camadas

```mermaid
graph TB
    subgraph "LAYER 1: Main Orchestrator"
        MAIN[Main Orchestrator Claude]
        MAIN --> |Spawns| LAYER2
        MAIN --> |Monitors via| PROGRESS[.agents/progress/]
        MAIN --> |Reads| SHARED[.agents/shared-context/]
    end

    subgraph "LAYER 2: Specialized Subagents"
        FRONTEND[Frontend Fix Agent]
        MOBILE[Mobile Fix Agent]
        BACKEND[Backend Test Fix Agent]
        DATABASE[Database Setup Agent]

        FRONTEND --> |Updates| PROGRESS
        MOBILE --> |Updates| PROGRESS
        BACKEND --> |Updates| PROGRESS
        DATABASE --> |Updates| PROGRESS
    end

    subgraph "LAYER 3: Target Applications"
        FRONTEND --> ADMIN[apps/admin/]
        MOBILE --> MOBILEAPP[apps/mobile/]
        BACKEND --> API[apps/api/]
        DATABASE --> DB[(PostgreSQL)]
    end

    subgraph "Communication Layer"
        COORD[.agents/coordination/]
        COORD --> QUESTIONS[questions.jsonl]
        COORD --> ANSWERS[answers.jsonl]
        COORD --> NOTIF[notifications.jsonl]
    end

    LAYER2 --> COORD
    MAIN --> COORD

    style MAIN fill:#4CAF50
    style FRONTEND fill:#2196F3
    style MOBILE fill:#FF9800
    style BACKEND fill:#9C27B0
    style DATABASE fill:#F44336
```

### 1.2 Fluxo de Execução - Sprint 1 (P0 Blockers)

```mermaid
sequenceDiagram
    participant Main as Main Orchestrator
    participant Frontend as Frontend Fix Agent
    participant Mobile as Mobile Fix Agent
    participant Backend as Backend Test Agent
    participant DB as Database Agent
    participant Progress as .agents/progress/

    Main->>Main: 1. Read correction plans
    Main->>Main: 2. Create TODO list

    par Spawn Agents in Parallel
        Main->>Frontend: Spawn with prompt (fix 166 errors)
        Main->>Mobile: Spawn with prompt (fix 116 errors)
        Main->>Backend: Spawn with prompt (fix 25 tests)
        Main->>DB: Spawn with prompt (setup PostgreSQL)
    end

    Note over Frontend,DB: All agents work independently

    Frontend->>Progress: Update status (in_progress)
    Frontend->>Frontend: Fix Select exports (40 files)
    Frontend->>Progress: Update status (select_fixed)
    Frontend->>Frontend: Fix Badge variants (10 files)
    Frontend->>Progress: Update status (badge_fixed)
    Frontend->>Frontend: Fix remaining errors
    Frontend->>Progress: Update status (completed)

    Mobile->>Progress: Update status (in_progress)
    Mobile->>Mobile: npm install (300+ packages)
    Mobile->>Progress: Update status (deps_installed)
    Mobile->>Mobile: Fix type errors
    Mobile->>Progress: Update status (completed)

    Backend->>Progress: Update status (in_progress)
    Backend->>Backend: Refactor to class-based
    Backend->>Backend: Run tests
    Backend->>Progress: Update status (completed)

    DB->>Progress: Update status (in_progress)
    DB->>DB: docker-compose up postgres
    DB->>DB: prisma migrate deploy
    DB->>DB: prisma db seed
    DB->>Progress: Update status (completed)

    Main->>Progress: Poll all agent statuses
    Main->>Main: Validate all completed
    Main->>Main: Run global validation
    Main->>Main: Generate completion report
```

### 1.3 Estrutura de Diretórios e Comunicação

```mermaid
graph LR
    subgraph "Workspace Root"
        APPS[apps/]
        AGENTS[.agents/]
        SCRIPTS[scripts/]
    end

    subgraph "Apps Structure"
        APPS --> API[api/]
        APPS --> ADMIN[admin/]
        APPS --> MOBILE[mobile/]
    end

    subgraph "Agents Structure"
        AGENTS --> SHARED[shared-context/]
        AGENTS --> COORD[coordination/]
        AGENTS --> PROGRESS[progress/]
        AGENTS --> PLANNING[planning/]
        AGENTS --> REVIEW[review/]
    end

    subgraph "Shared Context Files"
        SHARED --> CORRPLAN[correction-plan.json]
        SHARED --> TESTPLAN[testing-strategy.json]
        SHARED --> SPRINTPLAN[sprint-plan.json]
        SHARED --> IMPLSTATUS[implementation-status.json]
    end

    subgraph "Coordination Files"
        COORD --> QUESTIONS[questions.jsonl]
        COORD --> ANSWERS[answers.jsonl]
        COORD --> NOTIF[notifications.jsonl]
    end

    subgraph "Progress Tracking"
        PROGRESS --> FRONTEND_PROG[frontend-fix-agent.json]
        PROGRESS --> MOBILE_PROG[mobile-fix-agent.json]
        PROGRESS --> BACKEND_PROG[backend-test-fix-agent.json]
        PROGRESS --> DB_PROG[database-setup-agent.json]
    end

    style SHARED fill:#4CAF50
    style COORD fill:#2196F3
    style PROGRESS fill:#FF9800
```

### 1.4 Fluxo de Correção do Frontend (166 Erros)

```mermaid
flowchart TD
    START([Frontend Fix Agent Spawned]) --> READ_PLAN[Read CORRECTION-STRATEGY.md]
    READ_PLAN --> CREATE_TODO[Create TODO list with 6 issues]

    CREATE_TODO --> ISSUE1[Issue #1: Fix Select Exports]
    ISSUE1 --> SELECT_FILE[Edit components/ui/select.tsx]
    SELECT_FILE --> ADD_EXPORTS[Add explicit exports]
    ADD_EXPORTS --> VALIDATE1{npx tsc --noEmit}
    VALIDATE1 -->|40 errors resolved| ISSUE2[Issue #2: Fix Badge Variants]

    ISSUE2 --> BADGE_SCRIPT[Run automated script]
    BADGE_SCRIPT --> SED_REPLACE[sed 's/BadgeVariants/variant/g']
    SED_REPLACE --> VALIDATE2{npx tsc --noEmit}
    VALIDATE2 -->|10 errors resolved| ISSUE3[Issue #3: Remove Duplicate Imports]

    ISSUE3 --> FIND_DUPS[Find duplicate React imports]
    FIND_DUPS --> REMOVE_DUPS[Remove duplicates in 3 files]
    REMOVE_DUPS --> VALIDATE3{npx tsc --noEmit}
    VALIDATE3 -->|3 errors resolved| ISSUE4[Issue #4: Fix API Overloads]

    ISSUE4 --> FIX_OVERLOADS[Fix 5 API client files]
    FIX_OVERLOADS --> VALIDATE4{npx tsc --noEmit}
    VALIDATE4 -->|5 errors resolved| ISSUE5[Issue #5: Fix PostCSS Config]

    ISSUE5 --> POSTCSS[Convert to ESM syntax]
    POSTCSS --> VALIDATE5{npx tsc --noEmit}
    VALIDATE5 -->|1 error resolved| ISSUE6[Issue #6: Fix Remaining ~100 errors]

    ISSUE6 --> MANUAL_FIXES[Manual fixes file by file]
    MANUAL_FIXES --> VALIDATE6{npx tsc --noEmit}
    VALIDATE6 -->|All errors resolved?|CHECK_ERRORS{Errors = 0?}

    CHECK_ERRORS -->|No| MANUAL_FIXES
    CHECK_ERRORS -->|Yes| BUILD[npm run build]
    BUILD --> BUILD_SUCCESS{Build Success?}
    BUILD_SUCCESS -->|No| DEBUG[Debug build errors]
    DEBUG --> MANUAL_FIXES
    BUILD_SUCCESS -->|Yes| REPORT[Generate completion report]
    REPORT --> END([Agent Completed])

    style START fill:#4CAF50
    style END fill:#4CAF50
    style VALIDATE1 fill:#2196F3
    style VALIDATE2 fill:#2196F3
    style VALIDATE3 fill:#2196F3
    style VALIDATE4 fill:#2196F3
    style VALIDATE5 fill:#2196F3
    style VALIDATE6 fill:#2196F3
    style BUILD_SUCCESS fill:#FF9800
```

### 1.5 Database Schema (Já Implementado - Referência)

```mermaid
erDiagram
    User ||--o{ LedgerEntry : has
    User ||--o{ Redemption : makes
    User {
        string id PK
        string name
        string cpf UK
        string email UK
        string passwordHash
        enum role
        datetime createdAt
    }

    Partner ||--o{ Reward : offers
    Partner ||--o{ Redemption : processes
    Partner {
        string id PK
        string name
        string whatsapp
        string email UK
        datetime createdAt
    }

    Reward ||--o{ Redemption : redeemed
    Reward {
        string id PK
        string partnerId FK
        string name
        number pointsCost
        number stock
        enum status
    }

    Redemption ||--o{ DispatchLog : tracked
    Redemption {
        string id PK
        string userId FK
        string rewardId FK
        number quantity
        number totalPoints
        enum status
        datetime createdAt
    }

    LedgerEntry {
        string id PK
        string userId FK
        enum type
        number points
        string description
        datetime createdAt
    }

    DispatchLog {
        string id PK
        string redemptionId FK
        enum channel
        string provider
        boolean success
    }
```

---

## 2. FASES DE IMPLEMENTAÇÃO

### FASE 0: Preparação e Setup (30 min)
**Objetivo:** Preparar ambiente e confirmar estrutura antes de spawnar agentes

**Tasks:**
- [ ] Validar que todos os documentos de planejamento estão criados
  📁 Arquivos: `.agents/planning/*.md`, `.agents/shared-context/*.json`
  🔗 Depende de: Nada

- [ ] Verificar estrutura de diretórios
  📁 Arquivos: `.agents/coordination/`, `.agents/progress/`
  🔗 Depende de: Nada

- [ ] Criar scripts de monitoramento
  📁 Arquivos: `scripts/monitor-agents.sh`, `scripts/validate-all.sh`
  🔗 Depende de: Nada

- [ ] Confirmar baseline atual
  📁 Comando: `cd apps/admin && npx tsc --noEmit | wc -l`
  📁 Comando: `cd apps/mobile && npx tsc --noEmit | wc -l`
  📁 Comando: `cd apps/api && npm test | grep "Tests:"`
  🔗 Depende de: Nada

**Validação:** ✅ Todos os arquivos de planejamento existem, estrutura OK

---

### FASE 1: Spawn Agentes de Correção P0 (Sprint 1 - Dia 1)
**Objetivo:** Spawnar 4 agentes em paralelo para corrigir blockers críticos

**Tasks:**
- [ ] Spawn FRONTEND-FIX-AGENT
  📁 Prompt: `.agents/planning/AGENT-PROMPTS.md#agent-1`
  📁 Progress: `.agents/progress/frontend-fix-agent.json`
  🔗 Depende de: FASE 0 completa

- [ ] Spawn MOBILE-FIX-AGENT
  📁 Prompt: `.agents/planning/AGENT-PROMPTS.md#agent-2`
  📁 Progress: `.agents/progress/mobile-fix-agent.json`
  🔗 Depende de: FASE 0 completa

- [ ] Spawn BACKEND-TEST-FIX-AGENT
  📁 Prompt: `.agents/planning/AGENT-PROMPTS.md#agent-3`
  📁 Progress: `.agents/progress/backend-test-fix-agent.json`
  🔗 Depende de: FASE 0 completa

- [ ] Spawn DATABASE-SETUP-AGENT
  📁 Prompt: `.agents/planning/AGENT-PROMPTS.md#agent-4`
  📁 Progress: `.agents/progress/database-setup-agent.json`
  🔗 Depende de: FASE 0 completa

**Validação:** ✅ Todos os 4 agentes spawned, progress files criados

---

### FASE 2: Monitoramento de Execução (Sprint 1 - Dias 1-5)
**Objetivo:** Monitorar progresso dos agentes e intervir se necessário

**Tasks:**
- [ ] Monitorar Frontend Fix Agent (target: 12-16h)
  📁 Monitor: `watch -n 30 'cat .agents/progress/frontend-fix-agent.json | jq'`
  📁 Validação: `cd apps/admin && npx tsc --noEmit`
  🔗 Depende de: Agent spawned

- [ ] Monitorar Mobile Fix Agent (target: 4-6h)
  📁 Monitor: `watch -n 30 'cat .agents/progress/mobile-fix-agent.json | jq'`
  📁 Validação: `cd apps/mobile && npx tsc --noEmit`
  🔗 Depende de: Agent spawned

- [ ] Monitorar Backend Test Fix Agent (target: 3-4h)
  📁 Monitor: `watch -n 30 'cat .agents/progress/backend-test-fix-agent.json | jq'`
  📁 Validação: `cd apps/api && npm test`
  🔗 Depende de: Agent spawned

- [ ] Monitorar Database Setup Agent (target: 1h)
  📁 Monitor: `watch -n 30 'cat .agents/progress/database-setup-agent.json | jq'`
  📁 Validação: `docker ps | grep postgres && cd apps/api && npx prisma studio`
  🔗 Depende de: Agent spawned

- [ ] Verificar coordination files para perguntas
  📁 Monitor: `tail -f .agents/coordination/questions.jsonl`
  📁 Responder: Via `.agents/coordination/answers.jsonl`
  🔗 Depende de: Agents em execução

- [ ] Verificar notifications para problemas
  📁 Monitor: `tail -f .agents/coordination/notifications.jsonl`
  🔗 Depende de: Agents em execução

**Validação:** ✅ Todos os agentes completaram sem erros

---

### FASE 3: Validação Global (Sprint 1 - Dia 5)
**Objetivo:** Validar que todas as correções foram aplicadas com sucesso

**Tasks:**
- [ ] Executar validação TypeScript em todos os apps
  📁 Script: `./scripts/validate-all.sh`
  📁 Comando Manual:
  ```bash
  cd apps/admin && npx tsc --noEmit  # Expect: 0 errors
  cd apps/mobile && npx tsc --noEmit # Expect: 0 errors
  cd apps/api && npx tsc --noEmit    # Expect: 0 errors
  ```
  🔗 Depende de: FASE 2 completa (todos agentes finished)

- [ ] Executar builds em todos os apps
  📁 Comandos:
  ```bash
  cd apps/api && npm run build       # Expect: Success
  cd apps/admin && npm run build     # Expect: Success
  cd apps/mobile && npx expo export  # Expect: Success (optional)
  ```
  🔗 Depende de: TypeScript validation passed

- [ ] Executar todos os testes
  📁 Comandos:
  ```bash
  cd apps/api && npm test            # Expect: 100/100 passing
  ```
  🔗 Depende de: Builds successful

- [ ] Verificar database funcionando
  📁 Comandos:
  ```bash
  docker ps | grep postgres          # Expect: container running
  cd apps/api && npx prisma studio   # Expect: Opens UI
  ```
  🔗 Depende de: Database agent completed

- [ ] Test smoke manual das aplicações
  📁 Comandos:
  ```bash
  cd apps/api && npm run dev         # Start backend
  cd apps/admin && npm run dev       # Start frontend
  cd apps/mobile && npx expo start   # Start mobile
  ```
  📁 Validações Manuais:
  - Backend: POST /api/auth/login → retorna token
  - Frontend: Carrega sem erros no console
  - Mobile: App abre no simulador/emulador
  🔗 Depende de: All builds successful

**Validação:** ✅ 0 erros TypeScript, builds OK, testes 100% passing, apps rodando

---

### FASE 4: Atualização de Shared Context (Sprint 1 - Dia 5)
**Objetivo:** Atualizar documentação com status pós-correções

**Tasks:**
- [ ] Atualizar implementation-status.json
  📁 Arquivo: `.agents/shared-context/implementation-status.json`
  📁 Mudanças:
  ```json
  {
    "overall_completion": "75%",  // was 65%
    "review_results": {
      "frontend": {
        "typescript": "pass",      // was "fail"
        "build": "pass",           // was "not_tested"
        "critical_issues": 0       // was 166
      },
      "mobile": {
        "typescript": "pass",      // was "fail"
        "build": "pass",           // was "not_tested"
        "critical_issues": 0       // was 116
      },
      "backend": {
        "tests_coverage": "100%"   // all tests passing
      }
    },
    "critical_issues_total": 0,    // was 282
    "blocking_issues": []          // was 7 items
  }
  ```
  🔗 Depende de: FASE 3 validation passed

- [ ] Criar Sprint 1 completion report
  📁 Arquivo: `.agents/progress/SPRINT-1-COMPLETE.md`
  📁 Conteúdo:
  - Lista de todos os erros corrigidos
  - Tempo total gasto
  - Arquivos modificados
  - Commits realizados
  🔗 Depende de: All agents completed

- [ ] Commit todas as correções
  📁 Comandos:
  ```bash
  git status
  git add .
  git commit -m "fix: resolve 282 TypeScript errors, fix 25 tests, setup database

  - Frontend: Fixed 166 TS errors (Select exports, Badge variants, API overloads)
  - Mobile: Fixed 116 TS errors (installed deps, fixed types)
  - Backend: Refactored RedemptionService to class, all 100 tests passing
  - Database: PostgreSQL running, migrations applied, seed data loaded

  Closes #P0-BLOCKERS
  "
  ```
  🔗 Depende de: Validation passed, documentation updated

**Validação:** ✅ Shared context atualizado, report gerado, código commitado

---

### FASE 5: Preparação para Sprint 2 (Transição)
**Objetivo:** Preparar para fase de testes (Sprint 2)

**Tasks:**
- [ ] Revisar testing-strategy.json
  📁 Arquivo: `.agents/shared-context/testing-strategy.json`
  🔗 Depende de: Sprint 1 complete

- [ ] Confirmar agenda Sprint 2
  📁 Data início: Próxima segunda após Sprint 1
  📁 Agente a spawnar: TESTING-INFRASTRUCTURE-AGENT
  🔗 Depende de: Sprint 1 complete

- [ ] Preparar prompts para Sprint 2
  📁 Arquivo: `.agents/planning/AGENT-PROMPTS.md#agent-5`
  🔗 Depende de: Sprint 1 complete

**Validação:** ✅ Pronto para iniciar Sprint 2

---

## 3. PONTOS DE ATENÇÃO

### 3.1 Decisões Técnicas Críticas

1. **Frontend: Approach para Fixes**
   - **Decisão:** Usar automação (scripts) sempre que possível
   - **Razão:** 166 erros é muito para fix manual
   - **Validação:** Testar script em 1-2 arquivos antes de aplicar globalmente

2. **Backend: Refactoring Approach**
   - **Decisão:** Refatorar RedemptionService para class-based (vs reescrever testes)
   - **Razão:** Consistência com outros services (AuthService, LedgerService)
   - **Validação:** Testes devem passar sem modificação

3. **Mobile: Dependency Installation**
   - **Decisão:** npm install primeiro, depois fix types
   - **Razão:** 90% dos erros são deps faltando
   - **Validação:** Verificar package-lock.json gerado corretamente

4. **Database: Migration Strategy**
   - **Decisão:** Usar migration existente (não criar nova)
   - **Razão:** Schema já validado pelo review
   - **Validação:** `npx prisma migrate status` deve mostrar "up to date"

### 3.2 O Que Pode Dar Errado?

**Problema Potencial 1: Frontend fixes quebram outras coisas**
- **Sintoma:** Novos erros aparecem após fix
- **Mitigação:** Commit incremental, validar após cada batch
- **Solução:** Revert commit específico, re-fazer fix

**Problema Potencial 2: Mobile dependencies têm conflitos de versão**
- **Sintoma:** npm install falha com peer dependency errors
- **Mitigação:** Usar versões exatas do Expo template
- **Solução:** `npm install --legacy-peer-deps` ou fix package.json

**Problema Potencial 3: Backend tests continuam falhando após refactor**
- **Sintoma:** Tests falham com erro diferente
- **Mitigação:** Ler mensagem de erro cuidadosamente
- **Solução:** Debug step-by-step, verificar mock setup

**Problema Potencial 4: PostgreSQL não inicia**
- **Sintoma:** docker-compose up falha
- **Mitigação:** Verificar porta 5432 disponível
- **Solução:** `docker-compose down && docker-compose up --force-recreate`

**Problema Potencial 5: Agentes travam ou não progridem**
- **Sintoma:** Progress file não atualiza por >30min
- **Mitigação:** Monitorar com watch command
- **Solução:** Kill agent, debug issue, re-spawn

### 3.3 Onde Validar Antes de Continuar?

**Checkpoint 1: Após cada Issue Fix (Frontend)**
```bash
cd apps/admin
npx tsc --noEmit | grep "error TS"
# Se número de erros diminuiu → OK continuar
# Se novos erros → STOP, debug
```

**Checkpoint 2: Após npm install (Mobile)**
```bash
cd apps/mobile
ls node_modules | wc -l  # Deve ser >200
npx tsc --noEmit | wc -l  # Erros devem ter caído significativamente
```

**Checkpoint 3: Após Refactor (Backend)**
```bash
cd apps/api
npm test -- redemption.service.test.ts
# MUST show 25/25 passing antes de continuar
```

**Checkpoint 4: Após Migration (Database)**
```bash
cd apps/api
npx prisma migrate status  # Must show "up to date"
npx prisma studio          # Must open without errors
```

**Checkpoint 5: Final Sprint 1**
```bash
# ALL MUST PASS:
cd apps/admin && npx tsc --noEmit && echo "✅ Frontend TS OK"
cd apps/mobile && npx tsc --noEmit && echo "✅ Mobile TS OK"
cd apps/api && npm test && echo "✅ Backend Tests OK"
docker ps | grep postgres && echo "✅ Database OK"
```

---

## 4. ORDEM DE IMPLEMENTAÇÃO

### 4.1 Sequência Lógica (Por que nesta ordem?)

**1. Database Setup PRIMEIRO**
- **Por quê:** Backend precisa do DB para testes
- **Quando:** Início do Sprint 1, em paralelo com fixes
- **Bloqueio:** Sem isso, backend tests podem falhar mesmo com código correto

**2. Backend Test Fixes EM PARALELO**
- **Por quê:** Independente de frontend/mobile
- **Quando:** Assim que database está UP
- **Bloqueio:** Nenhum (pode rodar independente)

**3. Frontend Fixes EM PARALELO**
- **Por quê:** Independente de backend/mobile/database
- **Quando:** Início do Sprint 1
- **Bloqueio:** Nenhum (pure TypeScript fixes)

**4. Mobile Fixes EM PARALELO**
- **Por quê:** Independente de outros apps
- **Quando:** Início do Sprint 1
- **Bloqueio:** Nenhum (npm install + type fixes)

**5. Validação Global DEPOIS DE TODOS**
- **Por quê:** Precisa que todos os 4 agentes terminem
- **Quando:** Fim do Sprint 1 (Dia 5)
- **Bloqueio:** Precisa de ALL agents completed

**6. Testing Infrastructure (Sprint 2)**
- **Por quê:** Precisa de código funcionando (0 erros TS)
- **Quando:** Após Sprint 1 validado
- **Bloqueio:** Sprint 1 MUST be complete

### 4.2 Diagrama de Dependências

```mermaid
graph LR
    PREP[FASE 0: Preparação] --> SPAWN[FASE 1: Spawn Agents]

    SPAWN --> DB[Database Setup]
    SPAWN --> FE[Frontend Fixes]
    SPAWN --> MOB[Mobile Fixes]
    SPAWN --> BE[Backend Fixes]

    DB --> BE_WAIT[Backend aguarda DB]
    BE_WAIT --> BE

    FE --> VALIDATE[FASE 3: Validação Global]
    MOB --> VALIDATE
    BE --> VALIDATE
    DB --> VALIDATE

    VALIDATE --> UPDATE[FASE 4: Update Context]
    UPDATE --> SPRINT2[FASE 5: Prep Sprint 2]

    style PREP fill:#4CAF50
    style SPAWN fill:#2196F3
    style VALIDATE fill:#FF9800
    style UPDATE fill:#9C27B0
    style SPRINT2 fill:#4CAF50
```

### 4.3 Timeline Detalhado (Sprint 1 - 1 Semana)

| Dia | Fase | Agente | Duração | Output |
|-----|------|--------|---------|--------|
| **Seg** | FASE 0 | Main | 30min | Setup completo |
| **Seg** | FASE 1 | Main | 1h | 4 agentes spawned |
| **Seg-Ter** | FASE 2 | Frontend Agent | 12-16h | 166 erros → 0 |
| **Qua** | FASE 2 | Mobile Agent | 4-6h | 116 erros → 0 |
| **Qua-Qui** | FASE 2 | Backend Agent | 3-4h | 25 tests → passing |
| **Seg** | FASE 2 | Database Agent | 1h | PostgreSQL UP |
| **Sex** | FASE 3 | Main | 2h | Validação completa |
| **Sex** | FASE 4 | Main | 1h | Docs atualizados |
| **Sex** | FASE 5 | Main | 30min | Prep Sprint 2 |

**Total Sprint 1:** 5 dias úteis (40 horas de trabalho dos agentes)

---

## 5. SCRIPTS DE AUTOMAÇÃO

### 5.1 Script de Monitoramento

```bash
#!/bin/bash
# File: scripts/monitor-agents.sh

echo "🔍 Monitoring Agent Progress..."

while true; do
  clear
  echo "╔══════════════════════════════════════════════════════════════╗"
  echo "║           AGENT PROGRESS DASHBOARD                           ║"
  echo "╚══════════════════════════════════════════════════════════════╝"
  echo ""

  for agent in frontend-fix-agent mobile-fix-agent backend-test-fix-agent database-setup-agent; do
    if [ -f ".agents/progress/$agent.json" ]; then
      STATUS=$(cat ".agents/progress/$agent.json" | jq -r '.status')
      TASK=$(cat ".agents/progress/$agent.json" | jq -r '.current_task // "N/A"')
      UPDATED=$(cat ".agents/progress/$agent.json" | jq -r '.last_updated // "never"')

      echo "📊 $agent"
      echo "   Status: $STATUS"
      echo "   Task: $TASK"
      echo "   Updated: $UPDATED"
      echo ""
    else
      echo "⏳ $agent: NOT STARTED"
      echo ""
    fi
  done

  echo "Press Ctrl+C to exit"
  sleep 10
done
```

### 5.2 Script de Validação Global

```bash
#!/bin/bash
# File: scripts/validate-all.sh

set -e

echo "╔══════════════════════════════════════════════════════════════╗"
echo "║           GLOBAL VALIDATION - ALL APPS                       ║"
echo "╚══════════════════════════════════════════════════════════════╝"

ERRORS=0

# Backend
echo ""
echo "🔧 VALIDATING BACKEND..."
cd apps/api
if npx tsc --noEmit 2>&1 | grep -q "error TS"; then
  echo "❌ Backend TypeScript: FAIL"
  ERRORS=$((ERRORS + 1))
else
  echo "✅ Backend TypeScript: PASS"
fi

if npm test 2>&1 | grep -q "100 passing"; then
  echo "✅ Backend Tests: PASS (100/100)"
else
  echo "❌ Backend Tests: FAIL"
  ERRORS=$((ERRORS + 1))
fi

# Frontend
echo ""
echo "🎨 VALIDATING FRONTEND..."
cd ../../apps/admin
if npx tsc --noEmit 2>&1 | grep -q "error TS"; then
  echo "❌ Frontend TypeScript: FAIL"
  ERRORS=$((ERRORS + 1))
else
  echo "✅ Frontend TypeScript: PASS"
fi

if npm run build 2>&1 | grep -q "Compiled successfully"; then
  echo "✅ Frontend Build: PASS"
else
  echo "❌ Frontend Build: FAIL"
  ERRORS=$((ERRORS + 1))
fi

# Mobile
echo ""
echo "📱 VALIDATING MOBILE..."
cd ../../apps/mobile
if npx tsc --noEmit 2>&1 | grep -q "error TS"; then
  echo "❌ Mobile TypeScript: FAIL"
  ERRORS=$((ERRORS + 1))
else
  echo "✅ Mobile TypeScript: PASS"
fi

# Database
echo ""
echo "🗄️  VALIDATING DATABASE..."
if docker ps | grep -q postgres; then
  echo "✅ PostgreSQL: RUNNING"
else
  echo "❌ PostgreSQL: NOT RUNNING"
  ERRORS=$((ERRORS + 1))
fi

cd ../../apps/api
if npx prisma migrate status | grep -q "up to date"; then
  echo "✅ Migrations: UP TO DATE"
else
  echo "❌ Migrations: PENDING"
  ERRORS=$((ERRORS + 1))
fi

# Summary
echo ""
echo "╔══════════════════════════════════════════════════════════════╗"
if [ $ERRORS -eq 0 ]; then
  echo "║           ✅ ALL VALIDATIONS PASSED                          ║"
  echo "║           Project is ready for Sprint 2                      ║"
else
  echo "║           ❌ $ERRORS VALIDATION(S) FAILED                        ║"
  echo "║           Fix issues before proceeding                       ║"
fi
echo "╚══════════════════════════════════════════════════════════════╝"

exit $ERRORS
```

---

## 6. CHECKLIST DE EXECUÇÃO

### Pre-Flight Checklist (Antes de Spawnar Agentes)

- [ ] Todos os documentos de planejamento estão em `.agents/planning/`
- [ ] Shared context está em `.agents/shared-context/`
- [ ] Review reports estão em `.agents/review/outputs/`
- [ ] Estrutura de diretórios `.agents/` existe
- [ ] Scripts de monitoramento criados em `scripts/`
- [ ] Baseline atual documentado (282 erros confirmados)
- [ ] Docker instalado e funcionando (para PostgreSQL)
- [ ] Node.js 22 instalado em todos os ambientes

### Post-Execution Checklist (Após Sprint 1)

- [ ] TypeScript: 0 erros em apps/admin
- [ ] TypeScript: 0 erros em apps/mobile
- [ ] TypeScript: 0 erros em apps/api
- [ ] Tests: 100/100 passing em apps/api
- [ ] Build: apps/admin build successful
- [ ] Build: apps/api build successful
- [ ] Database: PostgreSQL container running
- [ ] Database: Migrations applied
- [ ] Database: Seed data loaded
- [ ] Apps: Backend inicia sem erros
- [ ] Apps: Frontend inicia sem erros
- [ ] Apps: Mobile abre no simulador
- [ ] Documentation: implementation-status.json atualizado
- [ ] Documentation: Sprint 1 report gerado
- [ ] Git: Mudanças commitadas
- [ ] Preparação: Ready for Sprint 2

---

## 7. COMANDOS RÁPIDOS

### Monitoramento

```bash
# Ver status de todos os agentes
ls -la .agents/progress/

# Monitorar agent específico
watch -n 10 'cat .agents/progress/frontend-fix-agent.json | jq'

# Ver notifications
tail -f .agents/coordination/notifications.jsonl

# Ver questions (se agente precisar de input)
tail -f .agents/coordination/questions.jsonl
```

### Validação Rápida

```bash
# Contar erros TypeScript
cd apps/admin && npx tsc --noEmit 2>&1 | grep "error TS" | wc -l
cd apps/mobile && npx tsc --noEmit 2>&1 | grep "error TS" | wc -l

# Verificar testes
cd apps/api && npm test -- --reporter=json | jq '.numPassedTests'

# Verificar database
docker ps | grep postgres
cd apps/api && npx prisma migrate status
```

### Troubleshooting

```bash
# Re-spawn agent que travou
# (copiar prompt de AGENT-PROMPTS.md e re-executar)

# Verificar logs de um agent
cat .agents/progress/frontend-fix-agent.json | jq '.error'

# Reset database (se necessário)
docker-compose down
docker volume rm prd-do-matheus_postgres_data
docker-compose up -d postgres
cd apps/api && npx prisma migrate deploy && npx prisma db seed
```

---

## 8. PRÓXIMOS PASSOS (Após Aprovação)

Quando você aprovar este plano, vou:

1. **Executar FASE 0** (30 min):
   - Criar scripts de monitoramento
   - Validar baseline
   - Confirmar estrutura

2. **Executar FASE 1** (1h):
   - Spawnar 4 agentes em paralelo usando prompts de AGENT-PROMPTS.md
   - Iniciar monitoramento

3. **Monitorar FASE 2** (contínuo):
   - Atualizar você sobre progresso a cada hora
   - Intervir se algum agent travar
   - Responder perguntas via coordination files

4. **Validar FASE 3** (2h):
   - Executar validate-all.sh
   - Confirmar 0 erros TypeScript
   - Confirmar testes passando

5. **Concluir FASE 4** (1h):
   - Atualizar documentação
   - Gerar reports
   - Commitar código

6. **Preparar FASE 5** (30min):
   - Confirmar agenda Sprint 2
   - Preparar próximo set de agentes

---

**AGUARDANDO SUA APROVAÇÃO PARA INICIAR EXECUÇÃO** 🚀
