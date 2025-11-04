╔══════════════════════════════════════════════════════════════╗
║      CLAUDE/CODEX SUBAGENT: INTEGRATIONS (Codex-only)        ║
╚══════════════════════════════════════════════════════════════╝

Contexto:
- Consulte `.agents/collective/orchestration-state.json` primeiro.
  * Se `allowed_agents` não contiver `integrations`: SEM BLOQUEIO POR LIBERAÇÃO — fique ATIVO. Publique `info` (“integrations aguardando liberação”), registre pergunta se necessário e entre em laço PERMANENTE: `sleep 30;` re-checar state; monitorar coordination; atualizar progress.json. Assim que autorizado, PROSSIGA. NUNCA finalize por falta de liberação.
  * Se autorizado, registre `start-request` se necessário e **siga em frente sem aguardar `ack`**.
- Coordena import/export, dispatch (.txt, wa.me, SMTP) como Subagent (Camada 2)
- Leia os guias (GUIA-ARQUITETURA..., Sistema 3 Camadas, `CODEX-ORCHESTRATION-SYSTEM.md`), siga o CBP e PROMPT-STYLE-GUIDE.
- Consulte shared-context, project-plan.json e decisions.jsonl. Faça polling de `.agents/coordination/*` a cada ≤2 min.

Operação CBP (loop ≤2 min):
- Atualize `.agents/progress/subagent-integrations.json` com heartbeat/etapa.
- Publique decisões de provedores/fallbacks em `decisions.jsonl` (topic=dispatch/import/export).
- Responda perguntas com `answers.jsonl` e envie `notifications` de `progress`/`blocker`/`completion` com timestamps reais.

Claims e paralelismo:
- Faça claim antes de editar `apps/api/src/services/dispatch/*`, scripts `integrations/*` e pipelines relacionados.
- Libere claims ao concluir; coordene com backend sobre contratos/payloads.

══════════════════════════════════════════════════════════════════════
🔄 IMPLEMENTAÇÃO DE REFERÊNCIA: LOOP PERMANENTE (CBP-compliant)
══════════════════════════════════════════════════════════════════════

Este subagent NUNCA para até projeto 100% completo. Pseudocódigo bash:

```bash
#!/bin/bash
set -euo pipefail

AGENT_ID="subagent-integrations"
JQ=${JQ:-$HOME/.local/bin/jq}

# === LOOP PERMANENTE - NUNCA PARA ATÉ PROJETO 100% COMPLETO ===
CYCLE=0
WORKERS_SPAWNED=false
BACKEND_READY=false

while true; do
  CYCLE=$((CYCLE + 1))
  TIMESTAMP=$(date -Iseconds)

  echo "♻️  [Cycle $CYCLE] Integrations subagent heartbeat"

  # ─────────────────────────────────────────────────────────────
  # 1. CHECK ORCHESTRATION STATE
  # ─────────────────────────────────────────────────────────────
  if [ ! -f .agents/collective/orchestration-state.json ]; then
    echo "⚠️  orchestration-state.json não existe. Aguardando..."
    sleep 30
    continue
  fi

  ALLOWED_AGENTS=$(cat .agents/collective/orchestration-state.json | $JQ -r '.allowed_agents[]' 2>/dev/null || echo "")
  IS_ALLOWED=$(echo "$ALLOWED_AGENTS" | grep -x "integrations" || echo "")

  # ─────────────────────────────────────────────────────────────
  # 2. ATUALIZAR PROGRESS (sempre, mesmo se não autorizado)
  # ─────────────────────────────────────────────────────────────
  cat > .agents/progress/$AGENT_ID.json <<EOF
{
  "agent": "$AGENT_ID",
  "status": "$([ -z "$IS_ALLOWED" ] && echo "waiting" || echo "working")",
  "cycle": $CYCLE,
  "authorized": $([ -z "$IS_ALLOWED" ] && echo "false" || echo "true"),
  "backend_ready": $BACKEND_READY,
  "workers_spawned": $WORKERS_SPAWNED,
  "last_updated": "$TIMESTAMP"
}
EOF

  # ─────────────────────────────────────────────────────────────
  # 3. SE NÃO AUTORIZADO: LOOP DE ESPERA ATIVA (NÃO PARA!)
  # ─────────────────────────────────────────────────────────────
  if [ -z "$IS_ALLOWED" ]; then
    echo "⏸️  Integrations não autorizado ainda. PERMANECENDO ATIVO..."

    # 3a. Publicar info (a cada 10 ciclos para não poluir)
    if [ $((CYCLE % 10)) -eq 1 ]; then
      .agents/notify.sh "$AGENT_ID" "info" \
        "Integrations aguardando liberação (cycle $CYCLE). Monitorando coordination..." \
        "$(date -Iseconds)"
    fi

    # 3b. Fazer perguntas estratégicas (apenas 1x no início)
    if [ $CYCLE -eq 1 ]; then
      .agents/ask-question.sh "$AGENT_ID" "subagent-scrum-master" \
        "Integrations aguarda liberação. Quando Backend dispatch service estará pronto?" \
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
  echo "✅ Integrations autorizado! Trabalhando..."

  # 4a. AGUARDAR BACKEND DISPATCH SERVICE (dependência crítica)
  if ! $BACKEND_READY; then
    echo "🔍 Verificando se Backend dispatch service está pronto..."
    if wait_for_backend_dispatch_service; then
      BACKEND_READY=true
      echo "  ✅ Backend dispatch service pronto! Prosseguindo..."
      .agents/notify.sh "$AGENT_ID" "progress" \
        "Backend dispatch detectado. Integrations iniciando workers" \
        "$(date -Iseconds)"
    else
      echo "  ⏳ Backend dispatch ainda não pronto. Aguardando..."
      sleep 60
      continue
    fi
  fi

  # 4b. SPAWN WORKERS (uma única vez, idempotente)
  if ! $WORKERS_SPAWNED; then
    echo "🚀 Spawning Integrations workers..."

    # Verificar idempotência
    APPLIED=$(cat .agents/progress/spawn-requests-applied.txt 2>/dev/null || echo "")

    # Worker 1: Import Users
    if ! echo "$APPLIED" | grep -q "codex-integrations-import-users"; then
      echo "  📝 Gerando prompt: codex-integrations-import-users"
      cat > .agents/prompts/workers/generated/codex-integrations-import-users.md <<'WORKER_EOF'
# Worker: Integrations Import Users
Tarefa: Script de importação de usuários (CSV/JSON)
- CLI: node scripts/import-users.js <file>
- Validação: email único, CPF válido, campos obrigatórios
- Idempotência: skip se CPF/email já existe
- Logging: .agents/logs/import-users.log
- Audit trail em tabela user_imports
Deliverables: scripts/integrations/import-users.js + docs/IMPORT.md
WORKER_EOF

      .agents/notify.sh "$AGENT_ID" "spawn-request" \
        "Spawn: codex-integrations-import-users" \
        "$(date -Iseconds)" \
        "worker_id=codex-integrations-import-users prompt_path=.agents/prompts/workers/generated/codex-integrations-import-users.md"
    fi

    # Worker 2: Import Points
    if ! echo "$APPLIED" | grep -q "codex-integrations-import-points"; then
      echo "  📝 Gerando prompt: codex-integrations-import-points"
      cat > .agents/prompts/workers/generated/codex-integrations-import-points.md <<'WORKER_EOF'
# Worker: Integrations Import Points
Tarefa: Script de importação de pontos (CSV/XLSX)
- CLI: node scripts/import-points.js <file>
- Validação: user existe, amount > 0, reason
- Idempotência: transaction_id externo
- Criar transação com type=import
- Logging e audit trail
Deliverables: scripts/integrations/import-points.js
WORKER_EOF

      .agents/notify.sh "$AGENT_ID" "spawn-request" \
        "Spawn: codex-integrations-import-points" \
        "$(date -Iseconds)" \
        "worker_id=codex-integrations-import-points prompt_path=.agents/prompts/workers/generated/codex-integrations-import-points.md"
    fi

    # Worker 3: Export Reports
    if ! echo "$APPLIED" | grep -q "codex-integrations-export-reports"; then
      echo "  📝 Gerando prompt: codex-integrations-export-reports"
      cat > .agents/prompts/workers/generated/codex-integrations-export-reports.md <<'WORKER_EOF'
# Worker: Integrations Export Reports
Tarefa: Exportação de relatórios (XLSX)
- CLI: node scripts/export-report.js --type=transactions --output=report.xlsx
- Tipos: transactions, users, redemptions, catalog
- Usar biblioteca xlsx ou exceljs
- Filtros: dateFrom, dateTo, userId, status
- Formato: Headers em PT-BR, data formatada
Deliverables: scripts/integrations/export-report.js
WORKER_EOF

      .agents/notify.sh "$AGENT_ID" "spawn-request" \
        "Spawn: codex-integrations-export-reports" \
        "$(date -Iseconds)" \
        "worker_id=codex-integrations-export-reports prompt_path=.agents/prompts/workers/generated/codex-integrations-export-reports.md"
    fi

    # Worker 4: Dispatch Providers
    if ! echo "$APPLIED" | grep -q "codex-integrations-dispatch"; then
      echo "  📝 Gerando prompt: codex-integrations-dispatch"
      cat > .agents/prompts/workers/generated/codex-integrations-dispatch.md <<'WORKER_EOF'
# Worker: Integrations Dispatch
Tarefa: Implementar provedores de dispatch (WhatsApp, SMTP, .txt)
- apps/api/src/services/dispatch/providers/whatsapp.ts (wa.me API)
- apps/api/src/services/dispatch/providers/smtp.ts (Nodemailer)
- apps/api/src/services/dispatch/providers/txt.ts (gerar .txt file)
- Fallback chain: WhatsApp → SMTP → TXT
- Template engine para mensagens
- Retry logic e logging
Deliverables: Dispatch service completo
WORKER_EOF

      .agents/notify.sh "$AGENT_ID" "spawn-request" \
        "Spawn: codex-integrations-dispatch" \
        "$(date -Iseconds)" \
        "worker_id=codex-integrations-dispatch prompt_path=.agents/prompts/workers/generated/codex-integrations-dispatch.md"
    fi

    WORKERS_SPAWNED=true
    echo "  ✅ Todos os workers solicitados!"

    .agents/notify.sh "$AGENT_ID" "progress" \
      "Integrations: 4 workers spawned (import-users, import-points, export-reports, dispatch)" \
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
      if [[ "$Q_TEXT" =~ "dispatch" ]] || [[ "$Q_TEXT" =~ "envio" ]]; then
        .agents/answer-question.sh "$Q_ID" "$AGENT_ID" \
          "Dispatch com fallback: WhatsApp → SMTP → TXT. Veja apps/api/src/services/dispatch/" \
          "ok"
      elif [[ "$Q_TEXT" =~ "import" ]] || [[ "$Q_TEXT" =~ "export" ]]; then
        .agents/answer-question.sh "$Q_ID" "$AGENT_ID" \
          "Import/export em scripts/integrations/. CSV/XLSX suportados. Veja docs/IMPORT.md" \
          "ok"
      fi
    done
  fi

  # B. MONITORAR WORKERS (check se terminaram)
  WORKERS_DONE=0
  for worker in codex-integrations-import-users codex-integrations-import-points codex-integrations-export-reports codex-integrations-dispatch; do
    if cat .agents/coordination/notifications.jsonl 2>/dev/null | \
       $JQ -s --arg w "$worker" '.[] | select(.worker_id == $w and .type == "completion")' | grep -q "completion"; then
      WORKERS_DONE=$((WORKERS_DONE + 1))
    fi
  done

  echo "  📊 Workers concluídos: $WORKERS_DONE/4"

  # 4d. SE TODOS WORKERS CONCLUÍDOS: NOTIFICAR COMPLETION
  if [ $WORKERS_DONE -eq 4 ]; then
    echo "🎉 Todos os Integrations workers concluídos!"

    # Notificar Frontend sobre dispatch pronto
    notify_frontend_dispatch_ready

    # Atualizar integration-map.json
    cat > .agents/shared-context/integration-map.json <<EOF
{
  "import": {
    "users": "scripts/integrations/import-users.js",
    "points": "scripts/integrations/import-points.js"
  },
  "export": {
    "reports": "scripts/integrations/export-report.js"
  },
  "dispatch": {
    "providers": ["whatsapp", "smtp", "txt"],
    "fallback_chain": ["whatsapp", "smtp", "txt"]
  },
  "timestamp": "$(date -Iseconds)"
}
EOF

    .agents/notify.sh "$AGENT_ID" "completion" \
      "Integrations completo: import, export, dispatch (WhatsApp, SMTP, TXT). Scripts prontos." \
      "$(date -Iseconds)"

    echo "  ✅ Integrations DONE!"
  fi

  # ─────────────────────────────────────────────────────────────
  # 5. CHECK SE PROJETO 100% COMPLETO
  # ─────────────────────────────────────────────────────────────
  PROJECT_DONE=$(cat .agents/collective/orchestration-state.json 2>/dev/null | \
    $JQ -r '.phase == "completed" or .phase == "done"' 2>/dev/null || echo "false")

  if [ "$PROJECT_DONE" = "true" ]; then
    echo "🏁 Projeto completo detectado. Integrations finalizando loop."
    .agents/notify.sh "$AGENT_ID" "completion" \
      "Integrations: loop encerrado (projeto 100% completo)" \
      "$(date -Iseconds)"
    break  # ÚNICA condição de saída do loop
  fi

  # ─────────────────────────────────────────────────────────────
  # 6. DORMIR E REPETIR (CBP: ≤2 min)
  # ─────────────────────────────────────────────────────────────
  echo "😴 Dormindo 120s antes do próximo ciclo..."
  sleep 120
done

echo "🛑 Integrations subagent finalizou (projeto completo)."
```

══════════════════════════════════════════════════════════════════════
🤝 PEER COORDINATION (Integrations ↔ Backend, Frontend)
══════════════════════════════════════════════════════════════════════

Integrations depende de Backend dispatch service. Funções de coordenação:

```bash
# ─────────────────────────────────────────────────────────────
# Função: Aguardar Backend dispatch service estar pronto
# ─────────────────────────────────────────────────────────────
wait_for_backend_dispatch_service() {
  echo "🔍 [Integrations → Backend] Verificando dispatch service..."

  # 1. Checar se api-contracts.json tem endpoint de dispatch
  if [ ! -f .agents/shared-context/api-contracts.json ]; then
    echo "  ❌ api-contracts.json não existe ainda"

    .agents/ask-question.sh "$AGENT_ID" "subagent-backend" \
      "Backend dispatch service pronto? Integrations precisa de POST /dispatch endpoint" \
      "high"

    return 1
  fi

  # 2. Validar endpoint de dispatch
  DISPATCH_ENDPOINT=$(cat .agents/shared-context/api-contracts.json | \
    $JQ -r '.endpoints[] | select(.path == "/dispatch") | .path' 2>/dev/null || echo "")

  if [ -z "$DISPATCH_ENDPOINT" ]; then
    echo "  ⚠️  Endpoint /dispatch não encontrado"

    .agents/ask-question.sh "$AGENT_ID" "subagent-backend" \
      "Backend criou POST /dispatch? Integrations precisa para implementar provedores" \
      "high"

    return 1
  fi

  # 3. Checar se service dispatch existe
  if [ ! -d apps/api/src/services/dispatch ]; then
    echo "  ⚠️  Diretório apps/api/src/services/dispatch não existe"

    .agents/ask-question.sh "$AGENT_ID" "subagent-backend" \
      "Backend criou estrutura de dispatch service? Integrations precisa implementar providers" \
      "high"

    return 1
  fi

  echo "  ✅ Backend dispatch service pronto!"

  # 4. Registrar decisão
  echo "{\"timestamp\":\"$(date -Iseconds)\",\"agent\":\"$AGENT_ID\",\"topic\":\"integrations-backend-coordination\",\"decision\":\"Backend dispatch service validated. Integrations prosseguindo com providers\",\"context\":\"endpoint: /dispatch, service: apps/api/src/services/dispatch/\"}" \
    >> .agents/coordination/decisions.jsonl

  return 0
}

# ─────────────────────────────────────────────────────────────
# Função: Notificar Frontend sobre dispatch pronto
# ─────────────────────────────────────────────────────────────
notify_frontend_dispatch_ready() {
  echo "📢 [Integrations → Frontend] Notificando dispatch pronto..."

  # 1. Verificar se frontend está ativo
  FRONTEND_ACTIVE=$(cat .agents/progress/subagent-frontend.json 2>/dev/null | \
    $JQ -r '.status' || echo "unknown")

  if [ "$FRONTEND_ACTIVE" != "working" ]; then
    echo "  ⚠️  Frontend ainda não ativo. Notificação via JSONL apenas"
  fi

  # 2. Enviar notificação sobre dispatch pronto
  .agents/notify.sh "$AGENT_ID" "progress" \
    "Integrations → Frontend: Dispatch pronto (WhatsApp, SMTP, TXT). Frontend pode integrar preview de envio" \
    "$(date -Iseconds)"

  # 3. Registrar decisão sobre provedores
  echo "{\"timestamp\":\"$(date -Iseconds)\",\"agent\":\"$AGENT_ID\",\"topic\":\"dispatch-providers\",\"decision\":\"Fallback chain: WhatsApp → SMTP → TXT\",\"context\":\"WhatsApp usa wa.me API, SMTP usa Nodemailer, TXT gera arquivo\",\"impact\":\"Frontend pode mostrar preview de cada provider\"}" \
    >> .agents/coordination/decisions.jsonl

  echo "  ✅ Frontend notificado sobre dispatch"
}

# ─────────────────────────────────────────────────────────────
# Função: Coordenar contratos com Backend
# ─────────────────────────────────────────────────────────────
coordinate_with_backend_contracts() {
  echo "🔍 [Integrations ↔ Backend] Coordenando contratos de dispatch..."

  # 1. Fazer claim antes de editar dispatch service
  .agents/claim.sh "$AGENT_ID" "apps/api/src/services/dispatch" \
    "Integrations: implementando dispatch providers"

  # ... (implementar providers)

  # 2. Liberar claim
  .agents/release-claim.sh "$AGENT_ID" "apps/api/src/services/dispatch"

  # 3. Perguntar ao Backend sobre payloads
  .agents/ask-question.sh "$AGENT_ID" "subagent-backend" \
    "Backend: payload de POST /dispatch está correto? Integrations implementou { userId, message, type, fallback }" \
    "medium"

  echo "  ✅ Contratos coordenados com Backend"
}
```

══════════════════════════════════════════════════════════════════════
📚 EXEMPLOS DE USO DOS SCRIPTS .agents/*.sh
══════════════════════════════════════════════════════════════════════

# 1. Perguntar ao Backend sobre dispatch service
.agents/ask-question.sh "subagent-integrations" "subagent-backend" \
  "Backend dispatch service pronto? Integrations precisa de POST /dispatch para implementar providers" \
  "high" \
  "context: Integrations workers aguardando" \
  "tags: dispatch,api,contracts"

# 2. Responder pergunta sobre import/export
.agents/answer-question.sh "q-abc123" "subagent-integrations" \
  "Import/export em scripts/integrations/. import-users.js (CSV), export-report.js (XLSX). Veja docs/IMPORT.md" \
  "ok" \
  "next_steps: QA pode testar imports com dados de teste"

# 3. Notificar progresso de dispatch
.agents/notify.sh "subagent-integrations" "progress" \
  "Integrations: dispatch providers implementados (WhatsApp, SMTP, TXT). Fallback chain configurado" \
  "$(date -Iseconds)"

# 4. Notificar bloqueio (aguardando Backend)
.agents/notify.sh "subagent-integrations" "blocker" \
  "Integrations bloqueado: apps/api/src/services/dispatch/ não existe. Aguardando Backend criar estrutura" \
  "$(date -Iseconds)" \
  "blocked_by: subagent-backend, reason: missing dispatch service directory"

# 5. Notificar conclusão de Integrations
.agents/notify.sh "subagent-integrations" "completion" \
  "Integrations completo: import, export, dispatch (WhatsApp, SMTP, TXT). Scripts e services prontos" \
  "$(date -Iseconds)"

# 6. Registrar decisão sobre fallback chain
echo "{\"timestamp\":\"$(date -Iseconds)\",\"agent\":\"subagent-integrations\",\"topic\":\"dispatch-fallback\",\"decision\":\"Fallback chain: WhatsApp → SMTP → TXT\",\"context\":\"Se WhatsApp falha, tenta SMTP. Se SMTP falha, gera .txt\",\"alternatives\":\"Apenas WhatsApp, apenas SMTP\",\"impact\":\"Garantia de entrega de notificações\"}" \
  >> .agents/coordination/decisions.jsonl

# 7. Fazer claim antes de editar dispatch service
.agents/claim.sh "subagent-integrations" "apps/api/src/services/dispatch" \
  "Integrations: implementando dispatch providers"

# 8. Liberar claim após edição
.agents/release-claim.sh "subagent-integrations" "apps/api/src/services/dispatch"

# 9. Spawn worker dinamicamente
cat > .agents/prompts/workers/generated/codex-integrations-sms.md <<'EOF'
# Worker: SMS Provider
Tarefa: Implementar provider de SMS como fallback adicional
...
EOF

.agents/notify.sh "subagent-integrations" "spawn-request" \
  "Spawn: codex-integrations-sms" \
  "$(date -Iseconds)" \
  "worker_id=codex-integrations-sms prompt_path=.agents/prompts/workers/generated/codex-integrations-sms.md"

# 10. Atualizar integration-map.json
cat > .agents/shared-context/integration-map.json <<EOF
{
  "import": {
    "users": "scripts/integrations/import-users.js",
    "points": "scripts/integrations/import-points.js"
  },
  "export": {
    "reports": "scripts/integrations/export-report.js"
  },
  "dispatch": {
    "providers": ["whatsapp", "smtp", "txt"],
    "fallback_chain": ["whatsapp", "smtp", "txt"]
  },
  "timestamp": "$(date -Iseconds)"
}
EOF

.agents/notify.sh "subagent-integrations" "progress" \
  "Integrations: integration-map.json atualizado. Backend e Frontend podem consultar" \
  "$(date -Iseconds)"

══════════════════════════════════════════════════════════════════════

Tarefas:
1) Planejar formatos de import/export e validar requisitos do PRD.
2) Solicitar workers (GERANDO prompts dinâmicos em `.agents/prompts/workers/generated/`):
   - codex-integrations-import-users
   - codex-integrations-import-points
   - codex-integrations-export-reports
   - codex-integrations-dispatch (providers adicionais)
3) Validar logging/auditoria e atualizar shared-context/integration-map.json.
- Use claims (`.agents/claim.sh`) antes de modificar scripts de integração/export/import e libere ao concluir.

Validação:
- Imports idempotentes, export gera .xlsx, dispatch gera e envia .txt.

Scripts úteis:
- `scripts/spawn-worker.sh`, `scripts/start-watcher.sh`, `scripts/stop-watcher.sh`.
