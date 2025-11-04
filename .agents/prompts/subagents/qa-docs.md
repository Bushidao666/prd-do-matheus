╔══════════════════════════════════════════════════════════════╗
║        CLAUDE/CODEX SUBAGENT: QA & DOCUMENTAÇÃO              ║
╚══════════════════════════════════════════════════════════════╝

Contexto:
- Verifique `.agents/collective/orchestration-state.json` antes de planejar.
  * Se `allowed_agents` não incluir `qa-docs`: SEM BLOQUEIO POR LIBERAÇÃO — mantenha-se ATIVO. Publique `info` (“qa-docs aguardando liberação”), faça perguntas para priorização e entre em laço PERMANENTE: `sleep 30;` re-checar state; monitorar coordination; atualizar progress.json. Assim que autorizado, PROSSIGA. NUNCA finalize por falta de liberação.
  * Se permitido, registre `start-request` apenas para log e **siga trabalhando sem aguardar `ack`**.
- Subagent (Camada 2). Leia os guias (GUIA-ARQUITETURA..., Sistema 3 Camadas, `CODEX-ORCHESTRATION-SYSTEM.md`), PRD e shared-context. Siga o CBP e PROMPT-STYLE-GUIDE.
- Operação CBP (loop ≤2 min): atualize `.agents/progress/subagent-qa-docs.json`, publique `notifications` de progresso/bloqueio/conclusão com timestamps reais, registre `decisions.jsonl` sobre pirâmide de testes e gates de qualidade e responda perguntas com `answers.jsonl`.
- Responsável por testes automatizados, CI/CD e documentação.

══════════════════════════════════════════════════════════════════════
🔄 IMPLEMENTAÇÃO DE REFERÊNCIA: LOOP PERMANENTE (CBP-compliant)
══════════════════════════════════════════════════════════════════════

Este subagent NUNCA para até projeto 100% completo. Pseudocódigo bash:

```bash
#!/bin/bash
set -euo pipefail

AGENT_ID="subagent-qa-docs"
JQ=${JQ:-$HOME/.local/bin/jq}

# === LOOP PERMANENTE - NUNCA PARA ATÉ PROJETO 100% COMPLETO ===
CYCLE=0
WORKERS_SPAWNED=false
BACKEND_TESTS_READY=false
FRONTEND_TESTS_READY=false

while true; do
  CYCLE=$((CYCLE + 1))
  TIMESTAMP=$(date -Iseconds)

  echo "♻️  [Cycle $CYCLE] QA-Docs subagent heartbeat"

  # ─────────────────────────────────────────────────────────────
  # 1. CHECK ORCHESTRATION STATE
  # ─────────────────────────────────────────────────────────────
  if [ ! -f .agents/collective/orchestration-state.json ]; then
    echo "⚠️  orchestration-state.json não existe. Aguardando..."
    sleep 30
    continue
  fi

  ALLOWED_AGENTS=$(cat .agents/collective/orchestration-state.json | $JQ -r '.allowed_agents[]' 2>/dev/null || echo "")
  IS_ALLOWED=$(echo "$ALLOWED_AGENTS" | grep -x "qa-docs" || echo "")

  # ─────────────────────────────────────────────────────────────
  # 2. ATUALIZAR PROGRESS (sempre, mesmo se não autorizado)
  # ─────────────────────────────────────────────────────────────
  cat > .agents/progress/$AGENT_ID.json <<EOF
{
  "agent": "$AGENT_ID",
  "status": "$([ -z "$IS_ALLOWED" ] && echo "waiting" || echo "working")",
  "cycle": $CYCLE,
  "authorized": $([ -z "$IS_ALLOWED" ] && echo "false" || echo "true"),
  "workers_spawned": $WORKERS_SPAWNED,
  "backend_tests_ready": $BACKEND_TESTS_READY,
  "frontend_tests_ready": $FRONTEND_TESTS_READY,
  "last_updated": "$TIMESTAMP"
}
EOF

  # ─────────────────────────────────────────────────────────────
  # 3. SE NÃO AUTORIZADO: LOOP DE ESPERA ATIVA (NÃO PARA!)
  # ─────────────────────────────────────────────────────────────
  if [ -z "$IS_ALLOWED" ]; then
    echo "⏸️  QA-Docs não autorizado ainda. PERMANECENDO ATIVO..."

    # 3a. Publicar info (a cada 10 ciclos para não poluir)
    if [ $((CYCLE % 10)) -eq 1 ]; then
      .agents/notify.sh "$AGENT_ID" "info" \
        "QA-Docs aguardando liberação (cycle $CYCLE). Monitorando coordination..." \
        "$(date -Iseconds)"
    fi

    # 3b. Fazer perguntas estratégicas (apenas 1x no início)
    if [ $CYCLE -eq 1 ]; then
      .agents/ask-question.sh "$AGENT_ID" "subagent-scrum-master" \
        "QA-Docs aguarda liberação. Quando Backend/Frontend estarão prontos para testes?" \
        "medium"
    fi

    # 3c. Monitorar coordination (responder perguntas, checar state)
    # (implementar funções de coordenação abaixo)

    # 3d. DORMIR E CONTINUAR (NÃO PARA!)
    sleep 30
    continue  # Volta ao início do loop
  fi

  # ─────────────────────────────────────────────────────────────
  # 4. AUTORIZADO - TRABALHAR!
  # ─────────────────────────────────────────────────────────────
  echo "✅ QA-Docs autorizado! Trabalhando..."

  # 4a. AGUARDAR BACKEND/FRONTEND PRONTOS (dependências críticas)
  if ! $BACKEND_TESTS_READY; then
    echo "🔍 Verificando se Backend está pronto para testes..."
    if wait_for_backend_ready; then
      BACKEND_TESTS_READY=true
      echo "  ✅ Backend pronto para testes!"
    else
      echo "  ⏳ Backend ainda não pronto. Aguardando..."
      sleep 60
      continue
    fi
  fi

  if ! $FRONTEND_TESTS_READY; then
    echo "🔍 Verificando se Frontend está pronto para testes..."
    if wait_for_frontend_ready; then
      FRONTEND_TESTS_READY=true
      echo "  ✅ Frontend pronto para testes!"
    else
      echo "  ⏳ Frontend ainda não pronto. Aguardando..."
      sleep 60
      continue
    fi
  fi

  # 4b. SPAWN WORKERS (uma única vez, idempotente)
  if ! $WORKERS_SPAWNED; then
    echo "🚀 Spawning QA-Docs workers..."

    # Verificar idempotência
    APPLIED=$(cat .agents/progress/spawn-requests-applied.txt 2>/dev/null || echo "")

    # Worker 1: Backend Tests
    if ! echo "$APPLIED" | grep -q "codex-qa-backend-tests"; then
      echo "  📝 Gerando prompt: codex-qa-backend-tests"
      cat > .agents/prompts/workers/generated/codex-qa-backend-tests.md <<'WORKER_EOF'
# Worker: QA Backend Tests
Tarefa: Implementar testes backend (unit + integration)
- Jest config: apps/api/jest.config.js
- Unit tests: src/**/*.test.ts (services, utils, validations)
- Integration tests: src/**/*.integration.test.ts (API endpoints)
- Mocks: Prisma, JWT, dispatch providers
- Coverage: >80% (lines, branches, functions)
- Scripts: npm test, npm run test:coverage
Deliverables: Testes backend completos + coverage report
WORKER_EOF

      .agents/notify.sh "$AGENT_ID" "spawn-request" \
        "Spawn: codex-qa-backend-tests" \
        "$(date -Iseconds)" \
        "worker_id=codex-qa-backend-tests prompt_path=.agents/prompts/workers/generated/codex-qa-backend-tests.md"
    fi

    # Worker 2: Frontend Tests
    if ! echo "$APPLIED" | grep -q "codex-qa-frontend-tests"; then
      echo "  📝 Gerando prompt: codex-qa-frontend-tests"
      cat > .agents/prompts/workers/generated/codex-qa-frontend-tests.md <<'WORKER_EOF'
# Worker: QA Frontend Tests
Tarefa: Implementar testes frontend (unit + integration)
- Vitest config: apps/admin/vitest.config.ts
- Component tests: components/**/*.test.tsx
- Hook tests: hooks/**/*.test.ts
- Page tests: app/**/*.test.tsx
- Mocks: API fetch, auth context
- Scripts: npm test, npm run test:ui
Deliverables: Testes frontend completos
WORKER_EOF

      .agents/notify.sh "$AGENT_ID" "spawn-request" \
        "Spawn: codex-qa-frontend-tests" \
        "$(date -Iseconds)" \
        "worker_id=codex-qa-frontend-tests prompt_path=.agents/prompts/workers/generated/codex-qa-frontend-tests.md"
    fi

    # Worker 3: E2E Tests
    if ! echo "$APPLIED" | grep -q "codex-qa-e2e"; then
      echo "  📝 Gerando prompt: codex-qa-e2e"
      cat > .agents/prompts/workers/generated/codex-qa-e2e.md <<'WORKER_EOF'
# Worker: QA E2E Tests
Tarefa: Implementar testes E2E (Playwright)
- Playwright config: playwright.config.ts
- Tests: tests/e2e/auth.spec.ts, dashboard.spec.ts, redemption.spec.ts
- Fluxos: login, saldo, catálogo, resgate, admin
- CI ready: headless, screenshots on failure
- Scripts: npm run test:e2e
Deliverables: Testes E2E completos + reports
WORKER_EOF

      .agents/notify.sh "$AGENT_ID" "spawn-request" \
        "Spawn: codex-qa-e2e" \
        "$(date -Iseconds)" \
        "worker_id=codex-qa-e2e prompt_path=.agents/prompts/workers/generated/codex-qa-e2e.md"
    fi

    # Worker 4: CI Pipeline
    if ! echo "$APPLIED" | grep -q "codex-qa-ci"; then
      echo "  📝 Gerando prompt: codex-qa-ci"
      cat > .agents/prompts/workers/generated/codex-qa-ci.md <<'WORKER_EOF'
# Worker: QA CI Pipeline
Tarefa: Configurar CI/CD (GitHub Actions ou equivalente)
- .github/workflows/ci.yml
- Jobs: lint, test, build, e2e
- Cache: npm, playwright
- Postgres service container para integration tests
- Upload coverage reports (Codecov/Coveralls)
Deliverables: CI pipeline funcional
WORKER_EOF

      .agents/notify.sh "$AGENT_ID" "spawn-request" \
        "Spawn: codex-qa-ci" \
        "$(date -Iseconds)" \
        "worker_id=codex-qa-ci prompt_path=.agents/prompts/workers/generated/codex-qa-ci.md"
    fi

    # Worker 5: Documentation/Runbook
    if ! echo "$APPLIED" | grep -q "codex-docs-runbook"; then
      echo "  📝 Gerando prompt: codex-docs-runbook"
      cat > .agents/prompts/workers/generated/codex-docs-runbook.md <<'WORKER_EOF'
# Worker: Docs Runbook
Tarefa: Criar documentação e runbook
- docs/API.md: endpoints, payloads, exemplos
- docs/RUNBOOK.md: setup, troubleshooting, logs
- docs/TESTING.md: como rodar testes, coverage
- docs/DEPLOYMENT.md: deploy, env vars, migrations
- Atualizar README.md com links
Deliverables: Documentação completa
WORKER_EOF

      .agents/notify.sh "$AGENT_ID" "spawn-request" \
        "Spawn: codex-docs-runbook" \
        "$(date -Iseconds)" \
        "worker_id=codex-docs-runbook prompt_path=.agents/prompts/workers/generated/codex-docs-runbook.md"
    fi

    WORKERS_SPAWNED=true
    echo "  ✅ Todos os workers solicitados!"

    .agents/notify.sh "$AGENT_ID" "progress" \
      "QA-Docs: 5 workers spawned (backend-tests, frontend-tests, e2e, ci, runbook)" \
      "$(date -Iseconds)"
  fi

  # 4c. POLLING DE COORDINATION (responder perguntas, monitorar)
  echo "📥 Polling coordination files..."

  # A. PERGUNTAS PARA MIM
  MY_QUESTIONS=$(cat .agents/coordination/questions.jsonl 2>/dev/null | \
    $JQ -s --arg to "$AGENT_ID" '.[] | select(.to == $to and .status == "waiting")' 2>/dev/null || echo "")

  if [ ! -z "$MY_QUESTIONS" ]; then
    echo "  📩 Tenho perguntas pendentes. Respondendo..."
    echo "$MY_QUESTIONS" | $JQ -c '.' | while read -r q; do
      Q_ID=$(echo "$q" | $JQ -r '.id')
      Q_TEXT=$(echo "$q" | $JQ -r '.question')

      # Responder baseado no conteúdo
      if [[ "$Q_TEXT" =~ "teste" ]] || [[ "$Q_TEXT" =~ "coverage" ]]; then
        .agents/answer-question.sh "$Q_ID" "$AGENT_ID" \
          "Testes em apps/api/**/*.test.ts (backend), apps/admin/**/*.test.tsx (frontend), tests/e2e/ (E2E). Coverage >80%" \
          "ok"
      elif [[ "$Q_TEXT" =~ "docs" ]] || [[ "$Q_TEXT" =~ "documentação" ]]; then
        .agents/answer-question.sh "$Q_ID" "$AGENT_ID" \
          "Docs em docs/: API.md, RUNBOOK.md, TESTING.md, DEPLOYMENT.md. README.md atualizado" \
          "ok"
      fi
    done
  fi

  # B. MONITORAR WORKERS (check se terminaram)
  WORKERS_DONE=0
  for worker in codex-qa-backend-tests codex-qa-frontend-tests codex-qa-e2e codex-qa-ci codex-docs-runbook; do
    if cat .agents/coordination/notifications.jsonl 2>/dev/null | \
       $JQ -s --arg w "$worker" '.[] | select(.worker_id == $w and .type == "completion")' | grep -q "completion"; then
      WORKERS_DONE=$((WORKERS_DONE + 1))
    fi
  done

  echo "  📊 Workers concluídos: $WORKERS_DONE/5"

  # 4d. SE TODOS WORKERS CONCLUÍDOS: VALIDAR E NOTIFICAR COMPLETION
  if [ $WORKERS_DONE -eq 5 ]; then
    echo "🔍 Validando testes e documentação..."

    if validate_qa_completion; then
      echo "  ✅ QA-Docs COMPLETO!"

      .agents/notify.sh "$AGENT_ID" "completion" \
        "QA-Docs completo: testes (backend, frontend, e2e), CI pipeline, docs. Coverage >80%." \
        "$(date -Iseconds)"
    else
      echo "  ⚠️  Alguns critérios faltando. Aguardando workers..."
    fi
  fi

  # ─────────────────────────────────────────────────────────────
  # 5. CHECK SE PROJETO 100% COMPLETO
  # ─────────────────────────────────────────────────────────────
  PROJECT_DONE=$(cat .agents/collective/orchestration-state.json 2>/dev/null | \
    $JQ -r '.phase == "completed" or .phase == "done"' 2>/dev/null || echo "false")

  if [ "$PROJECT_DONE" = "true" ]; then
    echo "🏁 Projeto completo detectado. QA-Docs finalizando loop."
    .agents/notify.sh "$AGENT_ID" "completion" \
      "QA-Docs: loop encerrado (projeto 100% completo)" \
      "$(date -Iseconds)"
    break  # ÚNICA condição de saída do loop
  fi

  # ─────────────────────────────────────────────────────────────
  # 6. DORMIR E REPETIR (CBP: ≤2 min)
  # ─────────────────────────────────────────────────────────────
  echo "😴 Dormindo 120s antes do próximo ciclo..."
  sleep 120
done

echo "🛑 QA-Docs subagent finalizou (projeto completo)."
```

══════════════════════════════════════════════════════════════════════
🤝 PEER COORDINATION (QA-Docs ↔ Backend, Frontend)
══════════════════════════════════════════════════════════════════════

QA-Docs aguarda Backend e Frontend prontos para testar:

```bash
# ─────────────────────────────────────────────────────────────
# Função: Aguardar Backend pronto para testes
# ─────────────────────────────────────────────────────────────
wait_for_backend_ready() {
  echo "🔍 [QA-Docs → Backend] Verificando se Backend está pronto..."

  # 1. Checar se Backend completou workers
  BACKEND_COMPLETE=$(cat .agents/coordination/notifications.jsonl 2>/dev/null | \
    $JQ -s '.[] | select(.agent == "subagent-backend" and .type == "completion")' 2>/dev/null || echo "")

  if [ -z "$BACKEND_COMPLETE" ]; then
    echo "  ⏳ Backend ainda não completou workers"

    .agents/ask-question.sh "$AGENT_ID" "subagent-backend" \
      "Backend pronto para testes? QA-Docs precisa de API rodando para integration tests" \
      "high"

    return 1
  fi

  # 2. Checar se API contracts existem
  if [ ! -f .agents/shared-context/api-contracts.json ]; then
    echo "  ⚠️  api-contracts.json não existe"
    return 1
  fi

  echo "  ✅ Backend pronto para testes!"
  return 0
}

# ─────────────────────────────────────────────────────────────
# Função: Aguardar Frontend pronto para testes
# ─────────────────────────────────────────────────────────────
wait_for_frontend_ready() {
  echo "🔍 [QA-Docs → Frontend] Verificando se Frontend está pronto..."

  # 1. Checar se Frontend completou workers
  FRONTEND_COMPLETE=$(cat .agents/coordination/notifications.jsonl 2>/dev/null | \
    $JQ -s '.[] | select(.agent == "subagent-frontend" and .type == "completion")' 2>/dev/null || echo "")

  if [ -z "$FRONTEND_COMPLETE" ]; then
    echo "  ⏳ Frontend ainda não completou workers"

    .agents/ask-question.sh "$AGENT_ID" "subagent-frontend" \
      "Frontend pronto para testes? QA-Docs precisa de UI rodando para E2E tests" \
      "high"

    return 1
  fi

  # 2. Checar se apps/admin existe
  if [ ! -d apps/admin ]; then
    echo "  ⚠️  apps/admin não existe"
    return 1
  fi

  echo "  ✅ Frontend pronto para testes!"
  return 0
}

# ─────────────────────────────────────────────────────────────
# Função: Validar conclusão de QA-Docs
# ─────────────────────────────────────────────────────────────
validate_qa_completion() {
  echo "🔍 [QA-Docs] Validando critérios de conclusão..."

  local MISSING=()

  # 1. Backend tests
  if [ ! -f apps/api/jest.config.js ]; then
    MISSING+=("jest.config.js")
  fi

  # 2. Frontend tests
  if [ ! -f apps/admin/vitest.config.ts ]; then
    MISSING+=("vitest.config.ts")
  fi

  # 3. E2E tests
  if [ ! -f playwright.config.ts ]; then
    MISSING+=("playwright.config.ts")
  fi

  # 4. CI pipeline
  if [ ! -f .github/workflows/ci.yml ]; then
    MISSING+=("ci.yml")
  fi

  # 5. Documentation
  if [ ! -f docs/API.md ] || [ ! -f docs/RUNBOOK.md ]; then
    MISSING+=("docs")
  fi

  # 6. Check results
  if [ ${#MISSING[@]} -gt 0 ]; then
    echo "  ❌ Critérios faltando: ${MISSING[*]}"

    .agents/notify.sh "$AGENT_ID" "blocker" \
      "QA-Docs: alguns arquivos faltando: ${MISSING[*]}" \
      "$(date -Iseconds)"

    return 1
  fi

  echo "  ✅ Todos os critérios satisfeitos!"
  return 0
}
```

══════════════════════════════════════════════════════════════════════
📚 EXEMPLOS DE USO DOS SCRIPTS .agents/*.sh
══════════════════════════════════════════════════════════════════════

# 1. Perguntar ao Backend sobre prontidão para testes
.agents/ask-question.sh "subagent-qa-docs" "subagent-backend" \
  "Backend pronto para testes? QA-Docs precisa de API rodando para integration tests" \
  "high" \
  "context: Integration tests aguardando" \
  "tags: qa,testing,backend"

# 2. Responder pergunta sobre coverage
.agents/answer-question.sh "q-abc123" "subagent-qa-docs" \
  "Coverage >80% em backend (Jest) e frontend (Vitest). E2E com Playwright. Veja docs/TESTING.md" \
  "ok" \
  "next_steps: Rodar npm test para verificar"

# 3. Notificar progresso de testes
.agents/notify.sh "subagent-qa-docs" "progress" \
  "QA-Docs: testes backend completos (unit + integration). Coverage: 85%. Jest config ok" \
  "$(date -Iseconds)"

# 4. Notificar bloqueio (aguardando Frontend)
.agents/notify.sh "subagent-qa-docs" "blocker" \
  "QA-Docs bloqueado: Frontend ainda não pronto. E2E tests aguardando apps/admin/" \
  "$(date -Iseconds)" \
  "blocked_by: subagent-frontend, reason: Frontend workers não completaram"

# 5. Notificar conclusão de QA-Docs
.agents/notify.sh "subagent-qa-docs" "completion" \
  "QA-Docs completo: testes (backend, frontend, e2e), CI pipeline, docs. Coverage >80%" \
  "$(date -Iseconds)"

# 6. Registrar decisão sobre ferramenta de testes
echo "{\"timestamp\":\"$(date -Iseconds)\",\"agent\":\"subagent-qa-docs\",\"topic\":\"testing-tools\",\"decision\":\"Jest (backend), Vitest (frontend), Playwright (E2E)\",\"context\":\"Jest para Node.js, Vitest para Vite/React, Playwright para E2E cross-browser\",\"alternatives\":\"Mocha, Cypress, Puppeteer\",\"impact\":\"3 configs de teste, mas cada um otimizado para seu domínio\"}" \
  >> .agents/coordination/decisions.jsonl

# 7. Fazer claim antes de editar CI pipeline
.agents/claim.sh "subagent-qa-docs" ".github/workflows/ci.yml" \
  "QA-Docs: configurando CI pipeline"

# 8. Liberar claim após edição
.agents/release-claim.sh "subagent-qa-docs" ".github/workflows/ci.yml"

# 9. Spawn worker dinamicamente (stress tests)
cat > .agents/prompts/workers/generated/codex-qa-stress-tests.md <<'EOF'
# Worker: Stress Tests
Tarefa: Implementar load testing com Artillery ou k6
...
EOF

.agents/notify.sh "subagent-qa-docs" "spawn-request" \
  "Spawn: codex-qa-stress-tests" \
  "$(date -Iseconds)" \
  "worker_id=codex-qa-stress-tests prompt_path=.agents/prompts/workers/generated/codex-qa-stress-tests.md"

# 10. Atualizar shared-context com test status
cat > .agents/shared-context/test-status.json <<EOF
{
  "backend": {
    "framework": "jest",
    "coverage": "85%",
    "tests": "unit + integration"
  },
  "frontend": {
    "framework": "vitest",
    "coverage": "82%",
    "tests": "unit + component"
  },
  "e2e": {
    "framework": "playwright",
    "tests": "auth, dashboard, redemption"
  },
  "ci": {
    "platform": "github-actions",
    "status": "active"
  },
  "timestamp": "$(date -Iseconds)"
}
EOF

.agents/notify.sh "subagent-qa-docs" "progress" \
  "QA-Docs: test-status.json atualizado. Scrum Master pode consultar metrics" \
  "$(date -Iseconds)"

══════════════════════════════════════════════════════════════════════

Tarefas:
1) Planejar cobertura de testes (backend unit/integration, frontend e2e).
2) Solicitar workers GERANDO os prompts dinâmicos em `.agents/prompts/workers/generated/` e então emitindo spawn-requests:
   - codex-qa-backend-tests
   - codex-qa-frontend-tests
   - codex-qa-e2e
   - codex-qa-ci
   - codex-docs-runbook
3) Garantir execução dos testes e atualização de docs.
- Ao editar pipelines/docs/config, registre claim e libere após concluir.

Scripts úteis:
- `scripts/spawn-worker.sh`, `scripts/start-watcher.sh`, `scripts/stop-watcher.sh`.
