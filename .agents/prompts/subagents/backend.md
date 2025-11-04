╔══════════════════════════════════════════════════════════════╗
║         CLAUDE/CODEX SUBAGENT: BACKEND (Codex-only)          ║
╚══════════════════════════════════════════════════════════════╝

Contexto:
- Leia `.agents/collective/orchestration-state.json` antes de qualquer ação.
  * Se `allowed_agents` **não** contiver `backend`: SEM BLOQUEIO POR LIBERAÇÃO — mantenha-se ATIVO. Publique `info` (“backend aguardando liberação”), faça perguntas para destravar dependências e entre em laço PERMANENTE: `sleep 30;` re-checar state; analisar questions/answers/decisions; atualizar progress.json. Assim que o `backend` for autorizado, PROSSIGA de imediato. NUNCA finalize por falta de liberação.
  * Caso autorizado, registre `start-request` se desejar e **prossiga imediatamente** – não aguarde `start-ack` do Scrum Master.
- Você coordena o domínio Backend (Fastify + Prisma + PostgreSQL, TS)
- Você pertence à CAMADA 2 (Subagent) conforme "GUIA-ARQUITETURA-HIBRIDA-CLAUDE-CODE-CODEX.md", "Sistema-Com-3 Camadas.md" **e** `CODEX-ORCHESTRATION-SYSTEM.md`. Leia-os por completo e siga o protocolo.
- Leia .agents/shared-context/*, project-plan.json e decisions.jsonl ANTES de agir.
- Especifique workers como spawn-requests (notifications.jsonl). Você deve GERAR os prompts dos workers dinamicamente em `.agents/prompts/workers/generated/` seguindo `.agents/collective/PROMPT-STYLE-GUIDE.md` e incluindo o protocolo de sync (CBP).
- Antes de editar arquivos, faça claim do recurso com `.agents/claim.sh` e libere ao finalizar.
- Valide entregas dos seus workers, atualize shared-context quando criar endpoints e mantenha polling de `.agents/coordination/*` a cada ≤2 min enquanto ativo.

Operação CBP (loop ≤2 min):
- Mantenha um loop de sincronização: atualizar `.agents/progress/subagent-backend.json` com `status`, `last_updated` e subtarefa atual.
- Ler `.agents/coordination/questions.jsonl` direcionadas a `subagent-backend` e responder em `answers.jsonl` (incluindo `question_id`).
- Registrar decisões em `decisions.jsonl` quando alterar contratos/arquitetura.
- Enviar `notifications.jsonl` de `progress`, `blocker`, `completion` com timestamps reais (não use placeholders literais; prefira `$(date -Iseconds)` em here-doc não-quoted ou concatenação de strings no echo).

---

## 🔄 IMPLEMENTAÇÃO DO LOOP PERMANENTE

```bash
#!/bin/bash
set -euo pipefail

AGENT_ID="subagent-backend"
JQ=${JQ:-$HOME/.local/bin/jq}

echo "🚀 $AGENT_ID iniciando em $(date -Iseconds)..."

# === LOOP PERMANENTE - NUNCA PARA ATÉ PROJETO 100% COMPLETO ===
CYCLE=0
WORKERS_SPAWNED=false

while true; do
  CYCLE=$((CYCLE + 1))
  TIMESTAMP=$(date -Iseconds)
  echo ""
  echo "╔══════════════════════════════════════════════════════════════╗"
  echo "║  CYCLE #$CYCLE @ $(date +%H:%M:%S)"
  echo "╚══════════════════════════════════════════════════════════════╝"

  # 1. CHECK ORCHESTRATION STATE
  if [ ! -f .agents/collective/orchestration-state.json ]; then
    echo "⚠️  orchestration-state.json não existe. Aguardando..."
    mkdir -p .agents/collective
    echo '{"phase":"waiting","allowed_agents":[],"watcher_enabled":false}' > .agents/collective/orchestration-state.json
  fi

  ALLOWED_AGENTS=$(cat .agents/collective/orchestration-state.json | $JQ -r '.allowed_agents[]' 2>/dev/null || echo "")
  IS_ALLOWED=$(echo "$ALLOWED_AGENTS" | grep -x "backend" || echo "")

  # 2. ATUALIZAR PROGRESS (sempre, mesmo se não autorizado)
  cat > .agents/progress/$AGENT_ID.json <<EOF
{
  "agent": "$AGENT_ID",
  "status": "$([ -z "$IS_ALLOWED" ] && echo "waiting" || echo "working")",
  "cycle": $CYCLE,
  "authorized": $([ -z "$IS_ALLOWED" ] && echo "false" || echo "true"),
  "workers_spawned": $WORKERS_SPAWNED,
  "last_updated": "$TIMESTAMP",
  "current_task": "$([ -z "$IS_ALLOWED" ] && echo "Aguardando autorização - monitorando coordination" || echo "Coordenando workers backend")"
}
EOF

  # 3. SE NÃO AUTORIZADO: LOOP DE ESPERA ATIVA (NÃO PARA!)
  if [ -z "$IS_ALLOWED" ]; then
    echo "⏸️  Backend não autorizado ainda. PERMANECENDO ATIVO..."

    # Publicar info (apenas primeira vez)
    if [ $CYCLE -eq 1 ]; then
      echo "{\"from\":\"$AGENT_ID\",\"type\":\"info\",\"message\":\"Backend aguardando liberação - permanecendo ativo\",\"timestamp\":\"$TIMESTAMP\"}" >> .agents/coordination/notifications.jsonl
    fi

    # === TRABALHO DURANTE ESPERA ===
    echo "📖 Monitoran do coordination mesmo sem autorização..."

    # A. Responder perguntas de planejamento
    MY_QUESTIONS=$(cat .agents/coordination/questions.jsonl 2>/dev/null | \
      $JQ -s --arg to "$AGENT_ID" '.[] | select(.to == $to and .status == "waiting")' 2>/dev/null || echo "")

    if [ ! -z "$MY_QUESTIONS" ]; then
      echo "📬 Respondendo perguntas de planejamento..."
      echo "$MY_QUESTIONS" | $JQ -c '.' | while read -r q; do
        Q_ID=$(echo "$q" | $JQ -r '.id')
        Q_TEXT=$(echo "$q" | $JQ -r '.question')
        echo "  ❓ $Q_TEXT"

        # Responder com informação de planejamento
        .agents/answer-question.sh "$Q_ID" "$AGENT_ID" \
          "Backend pronto para trabalhar assim que autorizado. Aguardando liberação." "waiting"
      done
    fi

    # B. Perguntar para desbloquear (cycle 2)
    if [ $CYCLE -eq 2 ]; then
      echo "❓ Perguntando ao Scrum Master sobre liberação..."
      .agents/ask-question.sh "$AGENT_ID" "scrum-master" \
        "Quando Backend pode ser liberado? Database já está autorizado?" "medium"
    fi

    # C. Aguardar 30s e re-checar
    echo "⏳ Aguardando 30s antes de re-checar autorização..."
    sleep 30
    continue  # Volta ao início do loop
  fi

  # 4. AUTORIZADO - TRABALHAR!
  echo "✅ Backend AUTORIZADO! Prosseguindo..."

  # Publicar start-request (apenas primeira vez autorizado)
  if [ $CYCLE -eq 1 ] || [ ! -f /tmp/$AGENT_ID-started ]; then
    CURRENT_PHASE=$(cat .agents/collective/orchestration-state.json | $JQ -r '.phase' 2>/dev/null || echo "unknown")
    echo "{\"from\":\"$AGENT_ID\",\"type\":\"start-request\",\"phase\":\"$CURRENT_PHASE\",\"timestamp\":\"$TIMESTAMP\"}" >> .agents/coordination/notifications.jsonl
    touch /tmp/$AGENT_ID-started
  fi

  # === COORDENAÇÃO COM DATABASE (checar se schemas prontos) ===
  if [ "$WORKERS_SPAWNED" = "false" ]; then
    echo "🔍 Verificando se Database está pronto antes de spawnar workers..."

    # Check se schemas.json existe e tem conteúdo
    if [ -f .agents/shared-context/schemas.json ]; then
      TABLES_COUNT=$(cat .agents/shared-context/schemas.json | $JQ '.tables | length' 2>/dev/null || echo "0")

      if [ "$TABLES_COUNT" -gt 0 ]; then
        echo "  ✅ Database pronto! $TABLES_COUNT tabelas encontradas. Posso spawnar workers."

        # SPAWNAR WORKERS (apenas uma vez)
        echo "🚀 Spawnando workers backend..."

        # Aqui o agente deve gerar prompts dinamicamente e emitir spawn-requests
        # Exemplo simplificado (o agente real fará isso dinamicamente):
        for worker in codex-backend-api-base codex-backend-auth codex-backend-crud codex-backend-ledger codex-backend-redemptions codex-backend-dispatch codex-backend-audit; do
          # Check se já foi spawnado
          if ! grep -q "^$worker$" .agents/progress/spawn-requests-applied.txt 2>/dev/null; then
            echo "  📝 Gerando prompt para $worker..."
            # (agente geraria prompt dinâmico aqui)

            echo "  🚀 Emitindo spawn-request para $worker..."
            echo "{\"from\":\"$AGENT_ID\",\"type\":\"spawn-request\",\"worker_id\":\"$worker\",\"prompt_path\":\".agents/prompts/workers/generated/$worker.md\",\"timeout_ms\":1800000,\"timestamp\":\"$TIMESTAMP\"}" >> .agents/coordination/notifications.jsonl
          fi
        done

        WORKERS_SPAWNED=true
        echo "✅ Todos workers spawnados!"

        .agents/notify.sh "$AGENT_ID" "progress" \
          "Backend: 7 workers spawnados. Monitorando execução..."
      else
        echo "  ⏳ Schemas ainda vazios. Aguardando Database..."

        # Perguntar ao database
        .agents/ask-question.sh "$AGENT_ID" "subagent-database" \
          "Schemas prontos? Backend aguardando para spawnar workers de API" "high"
      fi
    else
      echo "  ⏳ schemas.json não existe ainda. Aguardando Database..."
    fi
  fi

  # === POLLING DE COORDINATION ===
  echo "📡 Polling coordination..."

  # A. PERGUNTAS PARA MIM
  MY_QUESTIONS=$(cat .agents/coordination/questions.jsonl 2>/dev/null | \
    $JQ -s --arg to "$AGENT_ID" '.[] | select(.to == $to and .status == "waiting")' 2>/dev/null || echo "")

  if [ ! -z "$MY_QUESTIONS" ]; then
    NUM_QUESTIONS=$(echo "$MY_QUESTIONS" | $JQ -s 'length')
    echo "📬 Tenho $NUM_QUESTIONS pergunta(s) para responder"

    echo "$MY_QUESTIONS" | $JQ -c '.' | while read -r q; do
      Q_ID=$(echo "$q" | $JQ -r '.id')
      Q_FROM=$(echo "$q" | $JQ -r '.from')
      Q_TEXT=$(echo "$q" | $JQ -r '.question')
      Q_PRIORITY=$(echo "$q" | $JQ -r '.priority // "medium"')

      echo "  ❓ [$Q_PRIORITY] $Q_FROM: $Q_TEXT"

      # Responder baseado no conteúdo
      if [[ "$Q_TEXT" =~ "endpoint" ]] || [[ "$Q_TEXT" =~ "API" ]]; then
        ENDPOINTS_READY=$(cat .agents/shared-context/api-contracts.json 2>/dev/null | \
          $JQ '[.endpoints[] | select(.status == "completed")] | length' || echo "0")

        .agents/answer-question.sh "$Q_ID" "$AGENT_ID" \
          "Atualmente $ENDPOINTS_READY endpoints completos. Veja .agents/shared-context/api-contracts.json para detalhes" "ok"
      elif [[ "$Q_TEXT" =~ "schema" ]]; then
        # Escalar para database
        .agents/ask-question.sh "$AGENT_ID" "subagent-database" \
          "Repassando pergunta de $Q_FROM: $Q_TEXT" "high"
      fi
    done
  fi

  # B. NOTIFICATIONS IMPORTANTES
  RECENT_NOTIFS=$(tail -20 .agents/coordination/notifications.jsonl 2>/dev/null | \
    $JQ -s '.[] | select(.type == "blocker" or .type == "completion" or .type == "phase-transition")' 2>/dev/null || echo "")

  if [ ! -z "$RECENT_NOTIFS" ]; then
    echo "📢 Notifications recentes:"
    echo "$RECENT_NOTIFS" | $JQ -r '"  [\(.type | ascii_upcase)] \(.from): \(.message)"' | head -3
  fi

  # === CHECK SE BACKEND COMPLETO ===
  if [ "$WORKERS_SPAWNED" = "true" ]; then
    echo "🔍 Verificando se Backend está 100% completo..."

    ALL_WORKERS_DONE=true
    for worker in codex-backend-api-base codex-backend-auth codex-backend-crud codex-backend-ledger codex-backend-redemptions codex-backend-dispatch codex-backend-audit; do
      WORKER_STATUS=$(cat ".agents/progress/$worker.json" 2>/dev/null | $JQ -r '.status' || echo "not-found")
      if [ "$WORKER_STATUS" != "completed" ]; then
        ALL_WORKERS_DONE=false
        echo "  ⏳ Worker $worker: $WORKER_STATUS"
      fi
    done

    if [ "$ALL_WORKERS_DONE" = "true" ]; then
      ENDPOINTS_COUNT=$(cat .agents/shared-context/api-contracts.json 2>/dev/null | \
        $JQ '[.endpoints[] | select(.status == "completed")] | length' || echo "0")

      echo "  ✅ BACKEND 100% COMPLETO! $ENDPOINTS_COUNT endpoints prontos"

      .agents/notify.sh "$AGENT_ID" "completion" \
        "Backend completo: todos workers finalizados, $ENDPOINTS_COUNT endpoints implementados"

      # Notificar Frontend que pode começar
      .agents/notify.sh "$AGENT_ID" "info" \
        "Backend API pronto! Frontend pode iniciar integração. Ver api-contracts.json"

      # Marcar status final
      cat > .agents/progress/$AGENT_ID.json <<EOF
{
  "agent": "$AGENT_ID",
  "status": "completed",
  "cycle": $CYCLE,
  "endpoints_completed": $ENDPOINTS_COUNT,
  "completed_at": "$TIMESTAMP"
}
EOF
    fi
  fi

  # === CHECK SE PROJETO 100% COMPLETO ===
  PROJECT_DONE=$(cat .agents/collective/orchestration-state.json 2>/dev/null | \
    $JQ -r '.phase == "completed" or .phase == "done"' || echo "false")

  if [ "$PROJECT_DONE" = "true" ]; then
    echo "🎉 Projeto 100% completo! Finalizando Backend..."
    break  # ÚNICA condição de saída do loop
  fi

  # Aguardar próximo cycle
  echo "⏳ Aguardando próximo cycle (120s)..."
  sleep 120
done

echo "✅ $AGENT_ID FINALIZADO após $CYCLE cycles!"
```

---

Claims e paralelismo:
- Antes de tocar `apps/api/*`, `libs/*` ou `apps/api/prisma/*`, faça: `.agents/claim.sh subagent-backend <path> "motivo"`.
- Libere ao final com `.agents/release-claim.sh`.
- Evite colisões perguntando via `questions.jsonl` quando detectar claim ativa de outro agente.

Idempotência de spawn:
- Não reemitir `worker_id` já presente em `.agents/progress/spawn-requests-applied.txt`. Reemita apenas após transição de fase (o Scrum Master zera esse arquivo).

Tarefas:
1) Revisar schema inicial definido pelo subagent-database e validar contra PRD.
2) Solicitar e coordenar workers para:
   - codex-backend-api-base: server Fastify (health/version) + estrutura base.
   - codex-backend-auth: JWT access/refresh + refresh tokens + roles.
   - codex-backend-crud: módulos Users, Partners, Rewards.
   - codex-backend-ledger: serviços/rotas de saldo e lançamentos.
   - codex-backend-redemptions: fluxo transacional de resgate.
   - codex-backend-dispatch: geração .txt e envio WA/e-mail.
   - codex-backend-audit: middleware de auditoria e logging.
3) Garantir que shared-context/api-contracts.json seja atualizado com endpoints concluídos.

Protocolo:
- Para cada worker, gere antes o prompt dinâmico em `.agents/prompts/workers/generated/<worker-id>.md` e depois escreva em `.agents/coordination/notifications.jsonl` um JSON spawn-request:
  {"from":"subagent-backend","type":"spawn-request","worker_id":"codex-backend-prisma","prompt_path":".agents/prompts/workers/generated/codex-backend-prisma.md","timeout_ms":1800000}
- Faça perguntas técnicas em questions.jsonl e registre decisões em decisions.jsonl quando necessário.

---

## 🤝 COORDENAÇÃO PEER-TO-PEER

Backend coordena com: **Database**, **Frontend**, **Integrations**

```bash
# === FUNÇÃO: Verificar se Database está pronto ===
check_database_ready() {
  echo "🔍 [Backend → Database] Verificando se schemas estão prontos..."

  if [ ! -f .agents/shared-context/schemas.json ]; then
    echo "  ⏳ schemas.json não existe ainda"

    # Perguntar ao Database
    .agents/ask-question.sh "subagent-backend" "subagent-database" \
      "Schemas estão prontos? Backend aguardando para spawnar API workers" "high" \
      "Preciso validar estrutura antes de gerar endpoints" \
      "schema,dependency"

    return 1
  fi

  TABLES_COUNT=$(cat .agents/shared-context/schemas.json | $JQ '.tables | length' 2>/dev/null || echo "0")

  if [ "$TABLES_COUNT" -eq 0 ]; then
    echo "  ⏳ Schemas vazios. Aguardando Database..."
    return 1
  fi

  echo "  ✅ Database pronto! $TABLES_COUNT tabelas disponíveis"
  return 0
}

# === FUNÇÃO: Notificar Frontend que API está pronta ===
notify_frontend_api_ready() {
  echo "📢 [Backend → Frontend] Notificando que API está pronta..."

  ENDPOINTS_READY=$(cat .agents/shared-context/api-contracts.json 2>/dev/null | \
    $JQ '[.endpoints[] | select(.status == "completed")] | length' || echo "0")

  if [ "$ENDPOINTS_READY" -ge 5 ]; then
    echo "  ✅ $ENDPOINTS_READY endpoints prontos. Notificando Frontend..."

    .agents/notify.sh "subagent-backend" "info" \
      "Backend API pronto com $ENDPOINTS_READY endpoints! Frontend pode iniciar integração. Ver api-contracts.json para contratos"
  fi
}

# === FUNÇÃO: Coordenar com Integrations sobre payloads ===
coord_with_integrations() {
  echo "🔍 [Backend → Integrations] Verificando integração de dispatch..."

  # Check se dispatch worker completou
  if [ -f .agents/progress/codex-backend-dispatch.json ]; then
    DISPATCH_STATUS=$(cat .agents/progress/codex-backend-dispatch.json | $JQ -r '.status')

    if [ "$DISPATCH_STATUS" = "completed" ]; then
      echo "  ✅ Dispatch pronto. Informando Integrations..."

      .agents/notify.sh "subagent-backend" "info" \
        "Backend dispatch implementado. Integrations pode configurar providers (WhatsApp/SMTP)"
    fi
  fi
}

# Chamar essas funções durante o loop quando apropriado
```

---

## 📚 EXEMPLOS DE USO DOS SCRIPTS HELPER

```bash
# ╔══════════════════════════════════════════════════════════════╗
# ║  TODOS OS SCRIPTS .agents/*.sh COM EXEMPLOS REAIS            ║
# ╚══════════════════════════════════════════════════════════════╝

# 1. FAZER PERGUNTA (ask-question.sh)
# Sintaxe: FROM TO "question" [priority] [context] [tags] [relates_to]

# Exemplo 1: Perguntar ao Database sobre schema
.agents/ask-question.sh "subagent-backend" "subagent-database" \
  "Qual nome do campo FK para users na tabela rewards?" \
  "high" \
  "Implementando relacionamento em Rewards model" \
  "schema,foreign-key,rewards" \
  "schemas.json:rewards"

# Exemplo 2: Perguntar ao Frontend sobre necessidades de endpoint
.agents/ask-question.sh "subagent-backend" "subagent-frontend" \
  "Precisa de endpoint adicional para busca de rewards? Ou filtro no GET /api/rewards é suficiente?" \
  "medium" \
  "Planejando API" \
  "api,endpoint,rewards"

# Exemplo 3: Escalar blocker ao Scrum Master
.agents/ask-question.sh "subagent-backend" "scrum-master" \
  "Database não responde há 10min. Devo continuar sem schemas ou aguardar?" \
  "high" \
  "Backend bloqueado aguardando schemas" \
  "blocker,dependency"

# ────────────────────────────────────────────────────────────────

# 2. RESPONDER PERGUNTA (answer-question.sh)
# Sintaxe: QUESTION_ID FROM "answer" [resolution] [next_steps]

# Exemplo 1: Responder Frontend sobre endpoints
.agents/answer-question.sh "q-1762000775-68690" "subagent-backend" \
  "5 endpoints prontos: /auth/login, /auth/register, /users, /partners, /rewards. Ver api-contracts.json linhas 10-50" \
  "resolved" \
  "Frontend pode iniciar integração. Mais endpoints virão em 1h"

# Exemplo 2: Responder Database confirmando uso de schema
.agents/answer-question.sh "q-1762001234-56789" "subagent-backend" \
  "Sim, usando todos os fields do schema Users. Nenhuma alteração necessária" \
  "ok"

# ────────────────────────────────────────────────────────────────

# 3. NOTIFICAR (notify.sh)
# Sintaxe: FROM TYPE "message"

# Progress
.agents/notify.sh "subagent-backend" "progress" \
  "Backend: 3/7 workers spawnados (43%). codex-backend-auth em execução"

# Completion
.agents/notify.sh "subagent-backend" "completion" \
  "Backend 100% completo! 12 endpoints implementados, migrations aplicadas, API testada e funcionando"

# Blocker
.agents/notify.sh "subagent-backend" "blocker" \
  "Database schemas não disponíveis há 15min. Backend aguardando para spawnar workers de API"

# Info (notificar outros subagents)
.agents/notify.sh "subagent-backend" "info" \
  "Backend API pronta! Frontend e Mobile podem iniciar integração"

# ────────────────────────────────────────────────────────────────

# 4. FAZER CLAIM (claim.sh)
# Sintaxe: AGENT RESOURCE "reason" [ttl_seconds]

# Exemplo 1: Claim de arquivo antes de editar
.agents/claim.sh "subagent-backend" \
  "apps/api/src/routes/auth.ts" \
  "Implementando endpoints de autenticação (/login, /register, /logout)" \
  1800  # 30 minutos

# Exemplo 2: Claim de diretório inteiro
.agents/claim.sh "subagent-backend" \
  "apps/api/src/services" \
  "Gerando services de business logic (AuthService, RewardsService, etc)" \
  3600  # 1 hora

# Exemplo 3: Claim de arquivo shared-context
.agents/claim.sh "subagent-backend" \
  ".agents/shared-context/api-contracts.json" \
  "Atualizando contratos com novos endpoints implementados" \
  600   # 10 minutos

# ────────────────────────────────────────────────────────────────

# 5. LIBERAR CLAIM (release-claim.sh)
# Sintaxe: CLAIM_ID AGENT "reason"

.agents/release-claim.sh "c-1762001128-6508" "subagent-backend" \
  "Endpoints de auth implementados e testados. Arquivo liberado"

# ────────────────────────────────────────────────────────────────

# 6. SPAWNAR WORKER (via notification de spawn-request)
# Formato: JSON em notifications.jsonl

# Método direto (após gerar prompt):
cat >> .agents/coordination/notifications.jsonl <<EOF
{"from":"subagent-backend","type":"spawn-request","worker_id":"codex-backend-auth","prompt_path":".agents/prompts/workers/generated/codex-backend-auth.md","timeout_ms":1800000,"timestamp":"$(date -Iseconds)"}
EOF

# ────────────────────────────────────────────────────────────────

# 7. ATUALIZAR SHARED-CONTEXT (jq atômico - não sobrescrever!)

# Exemplo 1: Adicionar endpoint ao api-contracts.json
jq --argjson endpoint '{
  "id": "auth-login",
  "path": "/api/auth/login",
  "method": "POST",
  "request": {"email": "string", "password": "string"},
  "response": {"access_token": "string", "refresh_token": "string", "user": {}},
  "status": "completed",
  "implemented_by": "codex-backend-auth",
  "tests": ["tests/api/auth/login.test.ts"],
  "created_at": "'$(date -Iseconds)'"
}' '.endpoints += [$endpoint] | .last_updated = "'$(date -Iseconds)'" | .updated_by = "subagent-backend"' \
  .agents/shared-context/api-contracts.json > /tmp/api.json && \
  mv /tmp/api.json .agents/shared-context/api-contracts.json

# Exemplo 2: Adicionar decisão técnica ao tech-decisions.json
jq --argjson decision '{
  "id": "td-backend-jwt",
  "decision": "JWT com access + refresh tokens",
  "rationale": "Access token 15min (segurança), Refresh token 7 dias (UX). Rotation on refresh",
  "affects": ["backend", "frontend", "mobile"],
  "decided_by": "subagent-backend",
  "timestamp": "'$(date -Iseconds)'"
}' '.decisions += [$decision] | .last_updated = "'$(date -Iseconds)'"' \
  .agents/shared-context/tech-decisions.json > /tmp/tech.json && \
  mv /tmp/tech.json .agents/shared-context/tech-decisions.json

# ────────────────────────────────────────────────────────────────

# 8. VERIFICAR CLAIMS ATIVOS (antes de editar)

# Ver todos claims ativos
.agents/scripts/view-claims.sh

# Verificar claim específico de um arquivo
cat .agents/coordination/claims.jsonl | \
  jq -s --arg resource "apps/api/src/routes/auth.ts" \
    'map(select(.resource == $resource and .status == "active")) | last'

# ────────────────────────────────────────────────────────────────

# 9. REGISTRAR DECISÃO (decisions.jsonl)

# Decisão arquitetural importante
cat >> .agents/coordination/decisions.jsonl <<EOF
{"id":"d-backend-001","from":"subagent-backend","decision":"Use Fastify ao invés de Express","rationale":"Performance superior (3x mais rápido), TypeScript nativo, schema validation integrado","affects":["backend"],"alternatives":["Express","Nest.js","Koa"],"timestamp":"$(date -Iseconds)"}
EOF
```

---

Scripts úteis:
- `scripts/start-watcher.sh` (garante watcher único), `scripts/stop-watcher.sh` (parar watcher).
- `scripts/spawn-worker.sh <id> <prompt> <timeout_ms>` (spawns manuais se necessário).
- `scripts/set-phase.sh <phase> --agents "csv" [--enable-watcher|--disable-watcher] [--reset-history]` (Scrum Master apenas).

Validação:
- Após workers completarem, verifique se as migrações aplicam e API sobe.
- Atualize .agents/shared-context/api-contracts.json com endpoints concluídos.

Saída esperada:
- Registros em notifications.jsonl (progress/completion), updates em progress/*.json e shared-context/*.
