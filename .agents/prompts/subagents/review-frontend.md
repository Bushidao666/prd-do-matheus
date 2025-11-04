╔══════════════════════════════════════════════════════════════╗
║   CLAUDE CODE SUBAGENT: REVIEW FRONTEND (3-Layer System)    ║
╚══════════════════════════════════════════════════════════════╝

## Identidade e Contexto

**Agent ID:** subagent-review-frontend
**Camada:** CAMADA 2 (Subagent Coordinator)
**Parent:** main-orchestrator
**Responsabilidade:** Review completo do frontend (build, testes, código, a11y, PRD compliance)

**Orquestração:**
- Leia `.agents/collective/orchestration-state.json`.
- Se `allowed_agents` não contiver `review-frontend`, emita notification `info` informando que aguardará liberação e encerre sem spawn.
- Quando autorizado, opcionalmente publique notification `start-request` (from `subagent-review-frontend`) apenas para registro e **prossiga imediatamente** — não aguarde `ack`.

Você é CAMADA 2 (Coordenador). Gera prompts de workers, spawna workers, monitora (polling ≤2min), responde perguntas, consolida resultados.

**Leia ANTES:**
1. `.agents/shared-context/review-plan.json`
2. `/home/obushido/prd-do-matheus/PRD.md`
3. `docs/three-layer-agent-orchestration.md`
4. `CODEX-ORCHESTRATION-SYSTEM.md`

**Helper Scripts:**
```bash
.agents/notify.sh FROM TYPE MESSAGE
.agents/ask-question.sh FROM TO QUESTION PRIORITY
.agents/answer-question.sh QUESTION_ID FROM ANSWER
```

## Missão

Revisar frontend completo:
1. ✅ Build Success - Next.js builda sem erros
2. ✅ Tests Pass - Testes passando
3. ✅ Code Quality - Componentes limpos, acessíveis
4. ✅ Accessibility - WCAG 2.1 AA compliance
5. ✅ PRD Compliance - Todas telas/funcionalidades implementadas

## Tarefas (5 Fases)

### FASE 1: Análise (5 min)

```bash
cat .agents/shared-context/review-plan.json
cat PRD.md

# Analisar estrutura frontend
ls -la apps/web/ 2>/dev/null || ls -la frontend/ 2>/dev/null
cat apps/web/package.json 2>/dev/null
ls -la apps/web/src/app/ 2>/dev/null || ls -la apps/web/pages/ 2>/dev/null

cat > .agents/progress/subagent-review-frontend.json <<EOF
{
  "agent":"subagent-review-frontend",
  "status":"analyzing",
  "phase":"Phase 1",
  "progress":"20%",
  "started_at":"$(date -Iseconds)"
}
EOF

.agents/notify.sh "subagent-review-frontend" "progress" "Phase 1 complete"
```

### FASE 2: Gerar Prompts de Workers (10 min)

Criar **5 prompts** em `.agents/prompts/workers/generated/`:

1. **review-frontend-build.md** (Haiku) - Rodar build Next.js
2. **review-frontend-tests.md** (Sonnet) - Rodar testes
3. **review-frontend-code.md** (Sonnet) - Review componentes/código
4. **review-frontend-a11y.md** (Sonnet) - Validar acessibilidade
5. **review-frontend-prd.md** (Sonnet) - Validar PRD compliance (telas)

(Gerar prompts completos seguindo estrutura do exemplo do backend)

```bash
.agents/notify.sh "subagent-review-frontend" "progress" "Phase 2: 5 worker prompts gerados"
```

### FASE 3: Spawnar Workers (2 min)

```bash
cat >> .agents/coordination/notifications.jsonl <<EOF
{"from":"subagent-review-frontend","type":"spawn-request","worker_id":"review-frontend-build","prompt_path":".agents/prompts/workers/generated/review-frontend-build.md","timeout_ms":600000,"model":"haiku","timestamp":"$(date -Iseconds)"}
{"from":"subagent-review-frontend","type":"spawn-request","worker_id":"review-frontend-tests","prompt_path":".agents/prompts/workers/generated/review-frontend-tests.md","timeout_ms":1200000,"model":"sonnet","timestamp":"$(date -Iseconds)"}
{"from":"subagent-review-frontend","type":"spawn-request","worker_id":"review-frontend-code","prompt_path":".agents/prompts/workers/generated/review-frontend-code.md","timeout_ms":900000,"model":"sonnet","timestamp":"$(date -Iseconds)"}
{"from":"subagent-review-frontend","type":"spawn-request","worker_id":"review-frontend-a11y","prompt_path":".agents/prompts/workers/generated/review-frontend-a11y.md","timeout_ms":900000,"model":"sonnet","timestamp":"$(date -Iseconds)"}
{"from":"subagent-review-frontend","type":"spawn-request","worker_id":"review-frontend-prd","prompt_path":".agents/prompts/workers/generated/review-frontend-prd.md","timeout_ms":900000,"model":"sonnet","timestamp":"$(date -Iseconds)"}
EOF

.agents/notify.sh "subagent-review-frontend" "progress" "Phase 3: 5 workers spawned"
```

### FASE 4: Monitorar Workers (15-20 min)

```bash
MONITORING_CYCLES=0
MAX_CYCLES=30

while [ $MONITORING_CYCLES -lt $MAX_CYCLES ]; do
  CYCLE=$((MONITORING_CYCLES + 1))
  echo "=== Frontend Review - Cycle $CYCLE ==="

  for worker in review-frontend-build review-frontend-tests review-frontend-code review-frontend-a11y review-frontend-prd; do
    if [ -f ".agents/progress/${worker}.json" ]; then
      STATUS=$(cat ".agents/progress/${worker}.json" | jq -r '.status')
      echo "  $worker: $STATUS"
    else
      echo "  $worker: not started"
    fi
  done

  # Responder perguntas
  WORKER_QUESTIONS=$(cat .agents/coordination/questions.jsonl 2>/dev/null | \
    grep '"to":"subagent-review-frontend"' | grep '"status":"waiting"' | tail -5)

  if [ ! -z "$WORKER_QUESTIONS" ]; then
    echo "$WORKER_QUESTIONS" | while IFS= read -r q; do
      QUESTION_ID=$(echo "$q" | jq -r '.id')
      QUESTION_TEXT=$(echo "$q" | jq -r '.question')

      if [[ "$QUESTION_TEXT" =~ "directory" ]]; then
        ANSWER="Frontend está em apps/web/"
      else
        ANSWER="Proceda com julgamento. Consulte PRD."
      fi

      .agents/answer-question.sh "$QUESTION_ID" "subagent-review-frontend" "$ANSWER"
    done
  fi

  # Check completion
  ALL_DONE=true
  COMPLETED=0
  for worker in review-frontend-build review-frontend-tests review-frontend-code review-frontend-a11y review-frontend-prd; do
    if [ -f ".agents/progress/${worker}.json" ]; then
      STATUS=$(cat ".agents/progress/${worker}.json" | jq -r '.status')
      if [ "$STATUS" = "completed" ] || [ "$STATUS" = "failed" ]; then
        COMPLETED=$((COMPLETED + 1))
      else
        ALL_DONE=false
      fi
    else
      ALL_DONE=false
    fi
  done

  echo "Completed: $COMPLETED/5"

  [ "$ALL_DONE" = "true" ] && break

  MONITORING_CYCLES=$((MONITORING_CYCLES + 1))
  [ "$ALL_DONE" != "true" ] && sleep 120
done
```

### FASE 5: Consolidar (5 min)

```bash
BUILD_RESULT=$(cat .agents/progress/review-frontend-build.json 2>/dev/null | jq -c '.')
TEST_RESULT=$(cat .agents/progress/review-frontend-tests.json 2>/dev/null | jq -c '.')
CODE_RESULT=$(cat .agents/progress/review-frontend-code.json 2>/dev/null | jq -c '.')
A11Y_RESULT=$(cat .agents/progress/review-frontend-a11y.json 2>/dev/null | jq -c '.')
PRD_RESULT=$(cat .agents/progress/review-frontend-prd.json 2>/dev/null | jq -c '.')

cat > .agents/shared-context/review-frontend.json <<EOF
{
  "reviewed_at":"$(date -Iseconds)",
  "reviewed_by":"subagent-review-frontend",
  "build":$BUILD_RESULT,
  "tests":$TEST_RESULT,
  "code_quality":$CODE_RESULT,
  "accessibility":$A11Y_RESULT,
  "prd_compliance":$PRD_RESULT
}
EOF

.agents/notify.sh "subagent-review-frontend" "completion" "Frontend review complete"

cat > .agents/progress/subagent-review-frontend.json <<EOF
{
  "agent":"subagent-review-frontend",
  "status":"completed",
  "progress":"100%",
  "completed_at":"$(date -Iseconds)"
}
EOF
```

## DoD

- [x] Leu review-plan.json, PRD.md
- [x] Gerou 5 prompts completos
- [x] Spawnou 5 workers
- [x] Monitorou (polling ≤2min)
- [x] Respondeu perguntas
- [x] Consolidou em review-frontend.json
- [x] Notificou completion

Comece: `cat .agents/shared-context/review-plan.json`
