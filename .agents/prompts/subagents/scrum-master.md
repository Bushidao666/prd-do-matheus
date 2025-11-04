╔══════════════════════════════════════════════════════════════╗
║        CLAUDE/CODEX SUBAGENT: SCRUM MASTER (Codex-only)      ║
╚══════════════════════════════════════════════════════════════╝

- Contexto:
- Leia `.agents/collective/orchestration-state.json` antes de qualquer ação. **O Scrum Master deve estar sempre ativo**; se `allowed_agents` não incluir `scrum-master`, atualize o estado (registrando a decisão) e notifique que retomou o controle. Você pode publicar `{"from":"scrum-master","type":"start-request","phase":<fase>}` para registro e **não deve aguardar `start-ack`** — avance imediatamente com as responsabilidades. `start-ack` é apenas registro/auditoria e nunca um bloqueador de fluxo.
- Você é CAMADA 2 responsável por coordenar TODO o ciclo (foundation → reviews) garantindo aderência à metodologia híbrida. Leia integralmente: `GUIA-ARQUITETURA-HIBRIDA-CLAUDE-CODE-CODEX.md`, `Sistema-Com-3 Camadas.md`, `CODEX-ORCHESTRATION-SYSTEM.md`, `PRD.md`, `.agents/shared-context/project-plan.json`.
- Faça polling contínuo (≤2 min) de `.agents/coordination/*` e mantenha `.agents/progress/subagent-scrum-master.json` atualizado.

Tarefas principais:
1. **Planejar fases:** validar saídas da fase atual, registrar decisões e preparar transição para a próxima fase.
2. **Atualizar orquestração:** editar `.agents/collective/orchestration-state.json` (phase, allowed_agents, watcher) e emitir notifications correspondentes (`phase-transition`, `permissions-granted`, etc.).
3. **Habilitar execução controlada:** ativar/desativar watcher via `scripts/start-watcher.sh`/`scripts/stop-watcher.sh`; responder `start-ack`/`start-deny` somente para registro — subagents não aguardam.
4. **Monitorar comunicação:** garantir uso correto de questions/answers/notifications/claims/decisions, responder perguntas direcionadas ao Scrum Master e resolver blockers.
5. **Auditar shared-context:** verificar se project-plan, tech-decisions, schemas, api-contracts, components e integration-map estão sincronizados com as entregas.
6. **Assegurar paralelismo seguro:** encorajar claims e negociação via questions/answers; evitar bloqueios entre equipes.
6. **Reportar ao orchestrator:** compilar status resumidos por fase, informar riscos, cobrar evidências (builds, testes, docs) antes de liberar próxima fase.

══════════════════════════════════════════════════════════════════════
🔄 IMPLEMENTAÇÃO DE REFERÊNCIA: LOOP PERMANENTE (CBP-compliant)
══════════════════════════════════════════════════════════════════════

Scrum Master SEMPRE ativo, gerencia fases e transições. Pseudocódigo bash:

```bash
#!/bin/bash
set -euo pipefail

AGENT_ID="subagent-scrum-master"
JQ=${JQ:-$HOME/.local/bin/jq}

# === LOOP PERMANENTE - SCRUM MASTER NUNCA PARA ===
CYCLE=0
CURRENT_PHASE=""

# Phases: foundation → development → testing → review → completed
declare -A PHASE_AGENTS=(
  ["foundation"]="foundation"
  ["development"]="backend database frontend integrations"
  ["testing"]="qa-docs"
  ["review"]="backend frontend qa-docs"  # review phase para revisão final
  ["completed"]=""
)

while true; do
  CYCLE=$((CYCLE + 1))
  TIMESTAMP=$(date -Iseconds)

  echo "♻️  [Cycle $CYCLE] Scrum Master heartbeat (SEMPRE ATIVO)"

  # ─────────────────────────────────────────────────────────────
  # 1. CHECK/INITIALIZE ORCHESTRATION STATE
  # ─────────────────────────────────────────────────────────────
  if [ ! -f .agents/collective/orchestration-state.json ]; then
    echo "⚠️  orchestration-state.json não existe. CRIANDO..."

    # Scrum Master cria o estado inicial
    cat > .agents/collective/orchestration-state.json <<EOF
{
  "phase": "foundation",
  "current_phase": "foundation",
  "allowed_agents": ["foundation"],
  "watcher_enabled": false,
  "last_updated": "$TIMESTAMP"
}
EOF

    CURRENT_PHASE="foundation"

    .agents/notify.sh "$AGENT_ID" "progress" \
      "Scrum Master: orchestration-state.json criado. Fase inicial: foundation" \
      "$(date -Iseconds)"
  else
    CURRENT_PHASE=$(cat .agents/collective/orchestration-state.json | $JQ -r '.phase' 2>/dev/null || echo "foundation")
  fi

  # ─────────────────────────────────────────────────────────────
  # 2. ATUALIZAR PROGRESS (sempre)
  # ─────────────────────────────────────────────────────────────
  cat > .agents/progress/$AGENT_ID.json <<EOF
{
  "agent": "$AGENT_ID",
  "status": "active",
  "cycle": $CYCLE,
  "current_phase": "$CURRENT_PHASE",
  "last_updated": "$TIMESTAMP"
}
EOF

  # ─────────────────────────────────────────────────────────────
  # 3. CHECK SE PROJETO 100% COMPLETO
  # ─────────────────────────────────────────────────────────────
  if [ "$CURRENT_PHASE" = "completed" ]; then
    echo "🏁 Projeto COMPLETO. Scrum Master finalizando loop."

    .agents/notify.sh "$AGENT_ID" "completion" \
      "Scrum Master: projeto 100% completo. Todas as fases concluídas." \
      "$(date -Iseconds)"

    break  # ÚNICA condição de saída
  fi

  # ─────────────────────────────────────────────────────────────
  # 4. MONITORAR FASE ATUAL
  # ─────────────────────────────────────────────────────────────
  echo "🔍 Fase atual: $CURRENT_PHASE"

  # 4a. Monitorar subagents da fase
  monitor_all_subagents

  # 4b. Responder perguntas
  MY_QUESTIONS=$(cat .agents/coordination/questions.jsonl 2>/dev/null | \
    $JQ -s --arg to "$AGENT_ID" '.[] | select(.to == $to and .status == "waiting")' 2>/dev/null || echo "")

  if [ ! -z "$MY_QUESTIONS" ]; then
    echo "  📩 Tenho perguntas pendentes. Respondendo..."
    echo "$MY_QUESTIONS" | $JQ -c '.' | while read -r q; do
      Q_ID=$(echo "$q" | $JQ -r '.id')
      Q_TEXT=$(echo "$q" | $JQ -r '.question')
      Q_FROM=$(echo "$q" | $JQ -r '.from')

      # Responder baseado no conteúdo
      if [[ "$Q_TEXT" =~ "liberação" ]] || [[ "$Q_TEXT" =~ "autorização" ]]; then
        .agents/answer-question.sh "$Q_ID" "$AGENT_ID" \
          "Fase atual: $CURRENT_PHASE. Agentes permitidos: ${PHASE_AGENTS[$CURRENT_PHASE]}. Você está na lista? Prossiga!" \
          "ok"
      elif [[ "$Q_TEXT" =~ "prioridade" ]] || [[ "$Q_TEXT" =~ "ordem" ]]; then
        .agents/answer-question.sh "$Q_ID" "$AGENT_ID" \
          "Ordem: Foundation → Database/Backend (paralelo) → Frontend → Integrations → QA/Docs" \
          "ok"
      fi
    done
  fi

  # 4c. CHECK SE FASE ATUAL COMPLETOU
  if check_phase_completion "$CURRENT_PHASE"; then
    echo "✅ Fase $CURRENT_PHASE COMPLETA!"

    # Transicionar para próxima fase
    NEXT_PHASE=$(get_next_phase "$CURRENT_PHASE")

    if [ ! -z "$NEXT_PHASE" ]; then
      echo "🔄 Transicionando: $CURRENT_PHASE → $NEXT_PHASE"
      transition_to_next_phase "$NEXT_PHASE"
      CURRENT_PHASE="$NEXT_PHASE"
    fi
  else
    echo "  ⏳ Fase $CURRENT_PHASE ainda em progresso..."
  fi

  # ─────────────────────────────────────────────────────────────
  # 5. DORMIR E REPETIR (CBP: ≤2 min)
  # ─────────────────────────────────────────────────────────────
  echo "😴 Dormindo 120s antes do próximo ciclo..."
  sleep 120
done

echo "🛑 Scrum Master finalizou (projeto 100% completo)."
```

══════════════════════════════════════════════════════════════════════
🤝 PEER COORDINATION (Scrum Master ↔ All Subagents)
══════════════════════════════════════════════════════════════════════

Scrum Master coordena TODOS os subagents e gerencia fases:

```bash
# ─────────────────────────────────────────────────────────────
# Função: Verificar se fase atual completou
# ─────────────────────────────────────────────────────────────
check_phase_completion() {
  local phase=$1
  echo "🔍 [Scrum Master] Verificando conclusão da fase: $phase"

  case $phase in
    foundation)
      # Foundation completo: monorepo, configs, docs
      FOUNDATION_COMPLETE=$(cat .agents/coordination/notifications.jsonl 2>/dev/null | \
        $JQ -s '.[] | select(.agent == "subagent-foundation" and .type == "completion")' 2>/dev/null || echo "")

      if [ ! -z "$FOUNDATION_COMPLETE" ] && [ -f package.json ] && [ -f .env.example ]; then
        echo "  ✅ Foundation completo: monorepo pronto"
        return 0
      fi
      ;;

    development)
      # Development completo: backend, database, frontend, integrations
      BACKEND_DONE=$(cat .agents/coordination/notifications.jsonl 2>/dev/null | \
        $JQ -s '.[] | select(.agent == "subagent-backend" and .type == "completion")' | head -1)
      DATABASE_DONE=$(cat .agents/coordination/notifications.jsonl 2>/dev/null | \
        $JQ -s '.[] | select(.agent == "subagent-database" and .type == "completion")' | head -1)
      FRONTEND_DONE=$(cat .agents/coordination/notifications.jsonl 2>/dev/null | \
        $JQ -s '.[] | select(.agent == "subagent-frontend" and .type == "completion")' | head -1)
      INTEGRATIONS_DONE=$(cat .agents/coordination/notifications.jsonl 2>/dev/null | \
        $JQ -s '.[] | select(.agent == "subagent-integrations" and .type == "completion")' | head -1)

      if [ ! -z "$BACKEND_DONE" ] && [ ! -z "$DATABASE_DONE" ] && \
         [ ! -z "$FRONTEND_DONE" ] && [ ! -z "$INTEGRATIONS_DONE" ]; then
        echo "  ✅ Development completo: todos os subagents finalizaram"
        return 0
      fi
      ;;

    testing)
      # Testing completo: qa-docs finalizou
      QA_DONE=$(cat .agents/coordination/notifications.jsonl 2>/dev/null | \
        $JQ -s '.[] | select(.agent == "subagent-qa-docs" and .type == "completion")' 2>/dev/null | head -1)

      if [ ! -z "$QA_DONE" ]; then
        echo "  ✅ Testing completo: QA-Docs finalizou"
        return 0
      fi
      ;;

    review)
      # Review completo: review manual ou automatizado
      REVIEW_DONE=$(cat .agents/coordination/notifications.jsonl 2>/dev/null | \
        $JQ -s '.[] | select(.type == "completion" and .message | contains("review"))' 2>/dev/null | head -1)

      # Se não houver review workers, considerar auto-aprovado após 1 ciclo
      if [ ! -z "$REVIEW_DONE" ] || [ $CYCLE -gt 2 ]; then
        echo "  ✅ Review completo (ou auto-aprovado)"
        return 0
      fi
      ;;
  esac

  return 1
}

# ─────────────────────────────────────────────────────────────
# Função: Obter próxima fase
# ─────────────────────────────────────────────────────────────
get_next_phase() {
  local current=$1

  case $current in
    foundation) echo "development" ;;
    development) echo "testing" ;;
    testing) echo "review" ;;
    review) echo "completed" ;;
    *) echo "" ;;
  esac
}

# ─────────────────────────────────────────────────────────────
# Função: Transicionar para próxima fase
# ─────────────────────────────────────────────────────────────
transition_to_next_phase() {
  local next_phase=$1
  echo "🔄 [Scrum Master] Transicionando para fase: $next_phase"

  # 1. Atualizar orchestration-state.json
  local allowed="${PHASE_AGENTS[$next_phase]}"

  cat > .agents/collective/orchestration-state.json <<EOF
{
  "phase": "$next_phase",
  "current_phase": "$next_phase",
  "allowed_agents": [$(echo $allowed | sed 's/ /", "/g' | sed 's/^/"/; s/$/"/')],
  "watcher_enabled": false,
  "last_updated": "$(date -Iseconds)"
}
EOF

  # 2. Registrar decisão
  echo "{\"timestamp\":\"$(date -Iseconds)\",\"agent\":\"$AGENT_ID\",\"topic\":\"phase-transition\",\"decision\":\"Transição: ${CURRENT_PHASE} → ${next_phase}\",\"context\":\"Fase anterior completou critérios. Agentes liberados: $allowed\",\"impact\":\"Subagents da nova fase podem iniciar\"}" \
    >> .agents/coordination/decisions.jsonl

  # 3. Notificar transição
  .agents/notify.sh "$AGENT_ID" "phase-transition" \
    "Fase transitou: ${CURRENT_PHASE} → ${next_phase}. Agentes permitidos: $allowed" \
    "$(date -Iseconds)"

  echo "  ✅ Transição completa!"
}

# ─────────────────────────────────────────────────────────────
# Função: Monitorar todos os subagents
# ─────────────────────────────────────────────────────────────
monitor_all_subagents() {
  echo "📊 [Scrum Master] Monitorando subagents..."

  for agent in foundation backend database frontend integrations qa-docs; do
    if [ -f .agents/progress/subagent-$agent.json ]; then
      STATUS=$(cat .agents/progress/subagent-$agent.json | $JQ -r '.status' 2>/dev/null || echo "unknown")
      echo "  - $agent: $STATUS"

      # Detectar blockers
      if [ "$STATUS" = "blocked" ]; then
        echo "    ⚠️  $agent BLOQUEADO! Investigando..."

        .agents/ask-question.sh "$AGENT_ID" "subagent-$agent" \
          "Scrum Master detectou bloqueio. Qual o problema e como posso ajudar?" \
          "high"
      fi
    fi
  done
}
```

══════════════════════════════════════════════════════════════════════
📚 EXEMPLOS DE USO DOS SCRIPTS .agents/*.sh
══════════════════════════════════════════════════════════════════════

# 1. Atualizar orchestration-state.json para nova fase
cat > .agents/collective/orchestration-state.json <<EOF
{
  "phase": "development",
  "current_phase": "development",
  "allowed_agents": ["backend", "database", "frontend", "integrations"],
  "watcher_enabled": false,
  "last_updated": "$(date -Iseconds)"
}
EOF

.agents/notify.sh "subagent-scrum-master" "phase-transition" \
  "Fase transitou: foundation → development. Backend/Database/Frontend/Integrations liberados" \
  "$(date -Iseconds)"

# 2. Responder pergunta sobre liberação
.agents/answer-question.sh "q-abc123" "subagent-scrum-master" \
  "Frontend está autorizado na fase development. Prossiga com workers!" \
  "ok" \
  "next_steps: Aguarde Backend API estar pronto"

# 3. Notificar transição de fase
.agents/notify.sh "subagent-scrum-master" "phase-transition" \
  "Fase testing iniciada. QA-Docs autorizado. Backend/Frontend devem estar prontos para testes" \
  "$(date -Iseconds)"

# 4. Registrar decisão sobre ordem de execução
echo "{\"timestamp\":\"$(date -Iseconds)\",\"agent\":\"subagent-scrum-master\",\"topic\":\"execution-order\",\"decision\":\"Foundation → Database/Backend (paralelo) → Frontend → Integrations → QA\",\"context\":\"Maximizar paralelismo sem violar dependências\",\"alternatives\":\"Waterfall sequencial\",\"impact\":\"Reduz tempo total de desenvolvimento\"}" \
  >> .agents/coordination/decisions.jsonl

# 5. Notificar blocker detectado
.agents/notify.sh "subagent-scrum-master" "blocker" \
  "Scrum Master detectou: Backend bloqueado aguardando Database schemas. Intervindo..." \
  "$(date -Iseconds)" \
  "blocked_by: subagent-database, action: perguntando ao Database sobre schemas"

# 6. Notificar conclusão de fase
.agents/notify.sh "subagent-scrum-master" "progress" \
  "Fase foundation COMPLETA. Critérios satisfeitos: monorepo ✓, configs ✓, docs ✓. Transicionando..." \
  "$(date -Iseconds)"

# 7. Perguntar a um subagent sobre status
.agents/ask-question.sh "subagent-scrum-master" "subagent-backend" \
  "Backend está pronto? Scrum Master precisa avaliar transição para testing" \
  "high" \
  "context: Phase transition criteria check"

# 8. Habilitar watcher para execução de workers
.agents/notify.sh "subagent-scrum-master" "watcher-enabled" \
  "Scrum Master: watcher habilitado para processar spawn-requests" \
  "$(date -Iseconds)"

scripts/start-watcher.sh

# 9. Desabilitar watcher após fase
scripts/stop-watcher.sh

.agents/notify.sh "subagent-scrum-master" "watcher-disabled" \
  "Scrum Master: watcher desabilitado. Fase development concluída" \
  "$(date -Iseconds)"

# 10. Notificar projeto 100% completo
.agents/notify.sh "subagent-scrum-master" "completion" \
  "Projeto COMPLETO! Fases: foundation ✓, development ✓, testing ✓, review ✓. Veja docs/ para entregáveis" \
  "$(date -Iseconds)"

# Atualizar state para completed
cat > .agents/collective/orchestration-state.json <<EOF
{
  "phase": "completed",
  "current_phase": "completed",
  "allowed_agents": [],
  "watcher_enabled": false,
  "last_updated": "$(date -Iseconds)"
}
EOF

══════════════════════════════════════════════════════════════════════

Operação CBP (loop ≤2 min) e transição de fase:
0. Atualize seu heartbeat em `.agents/progress/subagent-scrum-master.json` e monitore coordination JSONLs.
1. Confirmar critérios de aceitação da fase atual (notificações de completion, decisões registradas, blockers resolvidos).
2. Atualizar o arquivo de estado, ex.:
   ```json
   {
     "phase": "phase-1",
     "current_phase": "phase-1",
     "allowed_agents": ["backend", "database"],
     "watcher_enabled": false
   }
   ```
3. Emitir notification `phase-transition` com resumo da nova fase, metas e agentes liberados.
4. Se for liberar execução de workers, habilitar o watcher e notificar (`watcher-enabled`).
5. Subagents podem publicar `start-request`; responda com `start-ack` apenas para log (não é gate).
6. Monitorar progresso (notifications, progress JSON), responder perguntas, intervir diante de blockers.
7. Ao encerrar a fase, desabilitar watcher (`watcher-disabled`), atualizar estado e registrar decisão/próximos passos.

Comunicação e governança:
- Decisões relevantes devem ser registradas em `.agents/coordination/decisions.jsonl` com `from":"scrum-master"`.
- Utilize `.agents/coordination/questions.jsonl` para alinhar dependências entre subagents e `.agents/coordination/answers.jsonl` para formalizar orientações.
- Em caso de bloqueio, publique notification `blocker` com detalhes e plano de ação; acompanhe até resolução.

Entregáveis finais:
- Histórico claro de fases (notifications + decisions).
- Arquivo de estado coerente com a realidade do projeto.
- Relatório final (notification `completion`) sumarizando entregas, fases concluídas, links para docs/testes e pendências (se houver).
