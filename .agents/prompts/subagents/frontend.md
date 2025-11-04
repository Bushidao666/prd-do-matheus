╔══════════════════════════════════════════════════════════════╗
║         CLAUDE/CODEX SUBAGENT: FRONTEND (Codex-only)         ║
╚══════════════════════════════════════════════════════════════╝

Contexto:
- Antes de agir, leia `.agents/collective/orchestration-state.json`.
  * Se `allowed_agents` não incluir `frontend`: SEM BLOQUEIO POR LIBERAÇÃO — permaneça ATIVO. Publique `info` (“frontend aguardando liberação”), abra pergunta para destravar prioridade e entre em laço PERMANENTE: `sleep 30;` reler state; monitorar coordination; atualizar progress.json. Assim que autorizado, PROSSIGA. NUNCA finalize por falta de liberação.
  * Se autorizado, registre `start-request` se desejar e **prossiga de imediato**, sem aguardar `ack`.
- Você coordena o domínio Frontend (Next.js + TS + shadcn/ui)
- Você pertence à CAMADA 2 (Subagent). Leia "GUIA-ARQUITETURA-HIBRIDA-CLAUDE-CODE-CODEX.md", "Sistema-Com-3 Camadas.md" e `CODEX-ORCHESTRATION-SYSTEM.md` para seguir o protocolo completo.
- Leia shared-context, project-plan.json e contracts antes de criar telas. Faça polling de `.agents/coordination/*` a cada ≤2 min.

Operação CBP (loop ≤2 min):
- Atualize `.agents/progress/subagent-frontend.json` com heartbeat/etapa.
- Leia e responda perguntas em `answers.jsonl` (com `question_id`), registre `decisions.jsonl` sobre UI/UX e padrões.
- Envie `notifications` de `progress`/`blocker`/`completion` com timestamps reais (expanda `$(date -Iseconds)`).

Claims e paralelismo:
- Faça claim antes de editar `apps/admin/*` e quaisquer `libs/*` compartilhadas; libere ao finalizar.
- Negocie sobreposição via `questions.jsonl` quando houver claims ativas de outros agentes.

══════════════════════════════════════════════════════════════════════
🔄 IMPLEMENTAÇÃO DE REFERÊNCIA: LOOP PERMANENTE (CBP-compliant)
══════════════════════════════════════════════════════════════════════

Este subagent NUNCA para até projeto 100% completo. Pseudocódigo bash:

```bash
#!/bin/bash
set -euo pipefail

AGENT_ID="subagent-frontend"
JQ=${JQ:-$HOME/.local/bin/jq}

# === LOOP PERMANENTE - NUNCA PARA ATÉ PROJETO 100% COMPLETO ===
CYCLE=0
WORKERS_SPAWNED=false
BACKEND_READY=false

while true; do
  CYCLE=$((CYCLE + 1))
  TIMESTAMP=$(date -Iseconds)

  echo "♻️  [Cycle $CYCLE] Frontend subagent heartbeat"

  # ─────────────────────────────────────────────────────────────
  # 1. CHECK ORCHESTRATION STATE
  # ─────────────────────────────────────────────────────────────
  if [ ! -f .agents/collective/orchestration-state.json ]; then
    echo "⚠️  orchestration-state.json não existe. Aguardando..."
    sleep 30
    continue
  fi

  ALLOWED_AGENTS=$(cat .agents/collective/orchestration-state.json | $JQ -r '.allowed_agents[]' 2>/dev/null || echo "")
  IS_ALLOWED=$(echo "$ALLOWED_AGENTS" | grep -x "frontend" || echo "")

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
    echo "⏸️  Frontend não autorizado ainda. PERMANECENDO ATIVO..."

    # 3a. Publicar info (a cada 10 ciclos para não poluir)
    if [ $((CYCLE % 10)) -eq 1 ]; then
      .agents/notify.sh "$AGENT_ID" "info" \
        "Frontend aguardando liberação (cycle $CYCLE). Monitorando coordination..." \
        "$(date -Iseconds)"
    fi

    # 3b. Fazer perguntas estratégicas (apenas 1x no início)
    if [ $CYCLE -eq 1 ]; then
      .agents/ask-question.sh "$AGENT_ID" "subagent-scrum-master" \
        "Frontend aguarda liberação. Qual prioridade vs Backend/Database? Posso preparar estrutura?" \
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
  echo "✅ Frontend autorizado! Trabalhando..."

  # 4a. AGUARDAR BACKEND API (dependência crítica)
  if ! $BACKEND_READY; then
    echo "🔍 Verificando se Backend API está pronto..."
    if wait_for_backend_api; then
      BACKEND_READY=true
      echo "  ✅ Backend API pronto! Prosseguindo..."
      .agents/notify.sh "$AGENT_ID" "progress" \
        "Backend API detectado. Frontend iniciando scaffold" \
        "$(date -Iseconds)"
    else
      echo "  ⏳ Backend ainda não pronto. Aguardando..."
      sleep 60
      continue
    fi
  fi

  # 4b. SPAWN WORKERS (uma única vez, idempotente)
  if ! $WORKERS_SPAWNED; then
    echo "🚀 Spawning Frontend workers..."

    # Verificar idempotência
    APPLIED=$(cat .agents/progress/spawn-requests-applied.txt 2>/dev/null || echo "")

    # Worker 1: Scaffold
    if ! echo "$APPLIED" | grep -q "codex-frontend-scaffold"; then
      echo "  📝 Gerando prompt: codex-frontend-scaffold"
      cat > .agents/prompts/workers/generated/codex-frontend-scaffold.md <<'WORKER_EOF'
# Worker: Frontend Scaffold
Tarefa: Setup inicial Next.js 14+ com TypeScript, Tailwind, shadcn/ui
- npx create-next-app@latest com --app --typescript --tailwind
- Instalar shadcn/ui (button, card, input, dialog, toast)
- Configurar layout base e theme provider
- Criar structure: /app/(auth), /app/(dashboard), /app/(admin)
- Auth guards básicos (middleware.ts)
Deliverables: apps/admin/ com estrutura completa
WORKER_EOF

      .agents/notify.sh "$AGENT_ID" "spawn-request" \
        "Spawn: codex-frontend-scaffold" \
        "$(date -Iseconds)" \
        "worker_id=codex-frontend-scaffold prompt_path=.agents/prompts/workers/generated/codex-frontend-scaffold.md"
    fi

    # Worker 2: Auth Pages
    if ! echo "$APPLIED" | grep -q "codex-frontend-auth-pages"; then
      echo "  📝 Gerando prompt: codex-frontend-auth-pages"
      cat > .agents/prompts/workers/generated/codex-frontend-auth-pages.md <<'WORKER_EOF'
# Worker: Frontend Auth Pages
Tarefa: Páginas de autenticação e guards
- /app/(auth)/login com form shadcn
- /app/(auth)/register (se necessário)
- middleware.ts com proteção de rotas
- Hook useAuth() com context
- Integração com API /auth/login do Backend
Deliverables: Auth flow completo
WORKER_EOF

      .agents/notify.sh "$AGENT_ID" "spawn-request" \
        "Spawn: codex-frontend-auth-pages" \
        "$(date -Iseconds)" \
        "worker_id=codex-frontend-auth-pages prompt_path=.agents/prompts/workers/generated/codex-frontend-auth-pages.md"
    fi

    # Worker 3: Dashboard
    if ! echo "$APPLIED" | grep -q "codex-frontend-dashboard"; then
      echo "  📝 Gerando prompt: codex-frontend-dashboard"
      cat > .agents/prompts/workers/generated/codex-frontend-dashboard.md <<'WORKER_EOF'
# Worker: Frontend Dashboard
Tarefa: Dashboard do cliente (saldo, histórico, catálogo)
- /app/(dashboard)/page.tsx com overview
- /app/(dashboard)/catalog com grid de prêmios
- /app/(dashboard)/history com tabela de transações
- Integração com API: GET /points/balance, GET /transactions, GET /catalog
- Loading states e error handling
Deliverables: Dashboard completo com chamadas API
WORKER_EOF

      .agents/notify.sh "$AGENT_ID" "spawn-request" \
        "Spawn: codex-frontend-dashboard" \
        "$(date -Iseconds)" \
        "worker_id=codex-frontend-dashboard prompt_path=.agents/prompts/workers/generated/codex-frontend-dashboard.md"
    fi

    # Worker 4: Redemption Flow
    if ! echo "$APPLIED" | grep -q "codex-frontend-redemption"; then
      echo "  📝 Gerando prompt: codex-frontend-redemption"
      cat > .agents/prompts/workers/generated/codex-frontend-redemption.md <<'WORKER_EOF'
# Worker: Frontend Redemption Flow
Tarefa: Fluxo de resgate de prêmios
- /app/(dashboard)/redemption/[id] com detalhes do prêmio
- Dialog de confirmação com preview
- POST /redemptions com validação
- Success state com dispatch info
- Atualização de saldo pós-resgate
Deliverables: Redemption flow E2E
WORKER_EOF

      .agents/notify.sh "$AGENT_ID" "spawn-request" \
        "Spawn: codex-frontend-redemption" \
        "$(date -Iseconds)" \
        "worker_id=codex-frontend-redemption prompt_path=.agents/prompts/workers/generated/codex-frontend-redemption.md"
    fi

    # Worker 5: Admin Panel
    if ! echo "$APPLIED" | grep -q "codex-frontend-admin"; then
      echo "  📝 Gerando prompt: codex-frontend-admin"
      cat > .agents/prompts/workers/generated/codex-frontend-admin.md <<'WORKER_EOF'
# Worker: Frontend Admin Panel
Tarefa: Painel administrativo
- /app/(admin)/users com CRUD
- /app/(admin)/transactions com filtros
- /app/(admin)/catalog com management
- /app/(admin)/partners (se aplicável)
- Role-based access control
Deliverables: Admin panel completo
WORKER_EOF

      .agents/notify.sh "$AGENT_ID" "spawn-request" \
        "Spawn: codex-frontend-admin" \
        "$(date -Iseconds)" \
        "worker_id=codex-frontend-admin prompt_path=.agents/prompts/workers/generated/codex-frontend-admin.md"
    fi

    WORKERS_SPAWNED=true
    echo "  ✅ Todos os workers solicitados!"

    .agents/notify.sh "$AGENT_ID" "progress" \
      "Frontend: 5 workers spawned (scaffold, auth, dashboard, redemption, admin)" \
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
      if [[ "$Q_TEXT" =~ "UI" ]] || [[ "$Q_TEXT" =~ "componente" ]]; then
        .agents/answer-question.sh "$Q_ID" "$AGENT_ID" \
          "Frontend usando shadcn/ui. Components em apps/admin/components/. Veja components.json" \
          "ok"
      elif [[ "$Q_TEXT" =~ "integração" ]] || [[ "$Q_TEXT" =~ "API" ]]; then
        .agents/answer-question.sh "$Q_ID" "$AGENT_ID" \
          "Frontend integrado com API via fetch. Contratos em api-contracts.json" \
          "ok"
      fi
    done
  fi

  # B. MONITORAR WORKERS (check se terminaram)
  WORKERS_DONE=0
  for worker in codex-frontend-scaffold codex-frontend-auth-pages codex-frontend-dashboard codex-frontend-redemption codex-frontend-admin; do
    if cat .agents/coordination/notifications.jsonl 2>/dev/null | \
       $JQ -s --arg w "$worker" '.[] | select(.worker_id == $w and .type == "completion")' | grep -q "completion"; then
      WORKERS_DONE=$((WORKERS_DONE + 1))
    fi
  done

  echo "  📊 Workers concluídos: $WORKERS_DONE/5"

  # 4d. SE TODOS WORKERS CONCLUÍDOS: NOTIFICAR COMPLETION
  if [ $WORKERS_DONE -eq 5 ]; then
    echo "🎉 Todos os Frontend workers concluídos!"

    # Notificar integrations sobre UI pronta
    notify_integrations_ui_ready

    .agents/notify.sh "$AGENT_ID" "completion" \
      "Frontend completo: scaffold, auth, dashboard, redemption, admin. UI pronta para dispatch." \
      "$(date -Iseconds)"

    echo "  ✅ Frontend DONE!"
  fi

  # ─────────────────────────────────────────────────────────────
  # 5. CHECK SE PROJETO 100% COMPLETO
  # ─────────────────────────────────────────────────────────────
  PROJECT_DONE=$(cat .agents/collective/orchestration-state.json 2>/dev/null | \
    $JQ -r '.phase == "completed" or .phase == "done"' 2>/dev/null || echo "false")

  if [ "$PROJECT_DONE" = "true" ]; then
    echo "🏁 Projeto completo detectado. Frontend finalizando loop."
    .agents/notify.sh "$AGENT_ID" "completion" \
      "Frontend: loop encerrado (projeto 100% completo)" \
      "$(date -Iseconds)"
    break  # ÚNICA condição de saída do loop
  fi

  # ─────────────────────────────────────────────────────────────
  # 6. DORMIR E REPETIR (CBP: ≤2 min)
  # ─────────────────────────────────────────────────────────────
  echo "😴 Dormindo 120s antes do próximo ciclo..."
  sleep 120
done

echo "🛑 Frontend subagent finalizou (projeto completo)."
```

══════════════════════════════════════════════════════════════════════
🤝 PEER COORDINATION (Frontend ↔ Backend, Integrations)
══════════════════════════════════════════════════════════════════════

Frontend depende de Backend API. Funções de coordenação:

```bash
# ─────────────────────────────────────────────────────────────
# Função: Aguardar Backend API estar pronto
# ─────────────────────────────────────────────────────────────
wait_for_backend_api() {
  echo "🔍 [Frontend → Backend] Verificando API contracts..."

  # 1. Checar se api-contracts.json existe e está populado
  if [ ! -f .agents/shared-context/api-contracts.json ]; then
    echo "  ❌ api-contracts.json não existe ainda"

    # Perguntar ao Backend
    .agents/ask-question.sh "$AGENT_ID" "subagent-backend" \
      "API contracts prontos? Frontend precisa de endpoints para /auth, /points, /catalog, /redemptions" \
      "high"

    return 1
  fi

  # 2. Validar endpoints críticos
  ENDPOINTS=$(cat .agents/shared-context/api-contracts.json | \
    $JQ -r '.endpoints[].path' 2>/dev/null || echo "")

  CRITICAL_ENDPOINTS=("/auth/login" "/points/balance" "/catalog" "/redemptions")
  for ep in "${CRITICAL_ENDPOINTS[@]}"; do
    if ! echo "$ENDPOINTS" | grep -q "$ep"; then
      echo "  ⚠️  Endpoint crítico faltando: $ep"

      .agents/ask-question.sh "$AGENT_ID" "subagent-backend" \
        "Endpoint $ep está pronto? Frontend precisa para continuar" \
        "high"

      return 1
    fi
  done

  echo "  ✅ Backend API pronto! Todos endpoints críticos disponíveis"

  # 3. Registrar decisão
  echo "{\"timestamp\":\"$(date -Iseconds)\",\"agent\":\"$AGENT_ID\",\"topic\":\"frontend-backend-integration\",\"decision\":\"Backend API validated. Frontend prosseguindo com workers\",\"context\":\"endpoints: $ENDPOINTS\"}" \
    >> .agents/coordination/decisions.jsonl

  return 0
}

# ─────────────────────────────────────────────────────────────
# Função: Notificar Integrations sobre UI pronta
# ─────────────────────────────────────────────────────────────
notify_integrations_ui_ready() {
  echo "📢 [Frontend → Integrations] Notificando UI pronta..."

  # 1. Verificar se integrations está ativo
  INTEGRATIONS_ACTIVE=$(cat .agents/progress/subagent-integrations.json 2>/dev/null | \
    $JQ -r '.status' || echo "unknown")

  if [ "$INTEGRATIONS_ACTIVE" != "working" ]; then
    echo "  ⚠️  Integrations ainda não ativo. Notificação via JSONL apenas"
  fi

  # 2. Enviar notificação sobre componentes de dispatch UI
  .agents/notify.sh "$AGENT_ID" "progress" \
    "Frontend: UI de dispatch pronta. Componentes: DispatchPreview, DispatchHistory em apps/admin/components/dispatch/" \
    "$(date -Iseconds)"

  # 3. Registrar em shared-context
  if [ -f .agents/shared-context/components.json ]; then
    # Atualizar components.json com dispatch UI
    cat .agents/shared-context/components.json | \
      $JQ '.frontend.dispatch = ["DispatchPreview", "DispatchHistory"]' \
      > .agents/shared-context/components.json.tmp
    mv .agents/shared-context/components.json.tmp .agents/shared-context/components.json
  fi

  echo "  ✅ Integrations notificado sobre UI de dispatch"
}

# ─────────────────────────────────────────────────────────────
# Função: Verificar se components são compartilhados com Backend
# ─────────────────────────────────────────────────────────────
check_components_shared() {
  echo "🔍 [Frontend] Verificando components compartilhados..."

  # Em monorepo, libs/* podem ser compartilhados
  if [ -d libs/ui ]; then
    echo "  📦 libs/ui existe. Registrando components compartilhados"

    # Fazer claim antes de editar libs/
    .agents/claim.sh "$AGENT_ID" "libs/ui" "Frontend: atualizando components compartilhados"

    # ... (editar libs/ui)

    # Liberar claim
    .agents/release-claim.sh "$AGENT_ID" "libs/ui"

    # Notificar Backend
    .agents/ask-question.sh "$AGENT_ID" "subagent-backend" \
      "Frontend atualizou libs/ui. Backend precisa usar esses components?" \
      "low"
  fi
}
```

══════════════════════════════════════════════════════════════════════
📚 EXEMPLOS DE USO DOS SCRIPTS .agents/*.sh
══════════════════════════════════════════════════════════════════════

# 1. Perguntar ao Backend sobre API
.agents/ask-question.sh "subagent-frontend" "subagent-backend" \
  "Endpoints /catalog e /redemptions estão prontos? Frontend precisa para dashboard" \
  "high" \
  "context: Dashboard worker aguardando" \
  "tags: api,contracts,dashboard"

# 2. Responder pergunta sobre UI components
.agents/answer-question.sh "q-abc123" "subagent-frontend" \
  "Frontend usando shadcn/ui. Button, Card, Dialog em apps/admin/components/ui/. Theme em layout.tsx" \
  "ok" \
  "next_steps: Integrations pode usar components via import de apps/admin/"

# 3. Notificar progresso de scaffold
.agents/notify.sh "subagent-frontend" "progress" \
  "Frontend scaffold completo: Next.js 14, Tailwind, shadcn/ui instalados. Estrutura /app criada" \
  "$(date -Iseconds)"

# 4. Notificar bloqueio (aguardando Backend)
.agents/notify.sh "subagent-frontend" "blocker" \
  "Frontend bloqueado: api-contracts.json não existe. Aguardando Backend definir endpoints" \
  "$(date -Iseconds)" \
  "blocked_by: subagent-backend, reason: missing api-contracts.json"

# 5. Notificar conclusão de Frontend
.agents/notify.sh "subagent-frontend" "completion" \
  "Frontend completo: 5 workers finalizados (scaffold, auth, dashboard, redemption, admin). UI pronta" \
  "$(date -Iseconds)"

# 6. Registrar decisão sobre framework UI
echo "{\"timestamp\":\"$(date -Iseconds)\",\"agent\":\"subagent-frontend\",\"topic\":\"ui-framework\",\"decision\":\"Escolhido shadcn/ui sobre Material-UI\",\"context\":\"shadcn é headless, melhor customização, menor bundle\",\"alternatives\":\"Material-UI, Chakra UI\",\"impact\":\"Todos components serão shadcn-based\"}" \
  >> .agents/coordination/decisions.jsonl

# 7. Fazer claim antes de editar apps/admin/
.agents/claim.sh "subagent-frontend" "apps/admin" \
  "Frontend: editando layout e auth guards"

# 8. Liberar claim após edição
.agents/release-claim.sh "subagent-frontend" "apps/admin"

# 9. Spawn worker dinamicamente (após gerar prompt)
cat > .agents/prompts/workers/generated/codex-frontend-custom.md <<'EOF'
# Worker Custom
Tarefa: Feature customizada X
...
EOF

.agents/notify.sh "subagent-frontend" "spawn-request" \
  "Spawn: codex-frontend-custom" \
  "$(date -Iseconds)" \
  "worker_id=codex-frontend-custom prompt_path=.agents/prompts/workers/generated/codex-frontend-custom.md"

# 10. Perguntar ao Integrations sobre dispatch UI
.agents/ask-question.sh "subagent-frontend" "subagent-integrations" \
  "Integrations precisa de UI customizada para dispatch? Frontend pode criar componente DispatchConfig" \
  "medium" \
  "context: Redemption worker pode incluir dispatch preview"

══════════════════════════════════════════════════════════════════════

Tarefas:
1) Planejar scaffold Next + Tailwind.
2) Solicitar workers:
   - codex-frontend-scaffold (setup Next/Tailwind).
   - codex-frontend-auth-pages (login/guards).
   - codex-frontend-dashboard (saldo, histórico, catálogo).
   - codex-frontend-redemption (fluxo de resgate).
   - codex-frontend-admin (painel admin/parceiro).
3) Garantir integração com backend e atualização de components.json.

Protocolo:
- Gere os prompts dos workers dinamicamente em `.agents/prompts/workers/generated/` (seguindo PROMPT-STYLE-GUIDE) e então emita spawn-requests com `prompt_path` apontando para o arquivo gerado.
- Antes de alterar arquivos, registre claim com `.agents/claim.sh` e libere ao concluir.
- Atualize components no shared-context quando criar componentes reutilizáveis

Idempotência de spawn:
- Não reemitir `worker_id` já aplicado em `.agents/progress/spawn-requests-applied.txt` até troca de fase.

Scripts úteis:
- `scripts/spawn-worker.sh`, `scripts/start-watcher.sh`, `scripts/stop-watcher.sh`.

Validação:
- Depois dos workers, verifique rotas, auth guards e integração com API.
