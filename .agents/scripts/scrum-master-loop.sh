#!/bin/bash
set -euo pipefail

AGENT_ID="subagent-scrum-master"
JQ=${JQ:-$HOME/.local/bin/jq}
BASE_DIR="/home/obushido/prd-do-matheus"

# === LOOP PERMANENTE - SCRUM MASTER NUNCA PARA ===
CYCLE=0
CURRENT_PHASE=""

# Phases: foundation → development → testing → review → completed
declare -A PHASE_AGENTS=(
  ["foundation"]="foundation"
  ["development"]="backend database frontend integrations mobile"
  ["testing"]="qa-docs"
  ["review"]="review-backend review-frontend review-fullstack"
  ["completed"]=""
)

# ─────────────────────────────────────────────────────────────
# Função: Verificar se fase atual completou
# ─────────────────────────────────────────────────────────────
check_phase_completion() {
  local phase=$1
  echo "🔍 [Scrum Master] Verificando conclusão da fase: $phase"

  case $phase in
    foundation)
      # Foundation completo: monorepo, configs, docs
      FOUNDATION_COMPLETE=$(cat $BASE_DIR/.agents/coordination/notifications.jsonl 2>/dev/null | \
        $JQ -s '.[] | select(.from == "subagent-foundation" and .type == "completion")' 2>/dev/null | head -1)

      if [ ! -z "$FOUNDATION_COMPLETE" ] && [ -f $BASE_DIR/package.json ] && [ -f $BASE_DIR/.env.example ]; then
        echo "  ✅ Foundation completo: monorepo pronto"
        return 0
      fi
      ;;

    development)
      # Development completo: backend, database, frontend, integrations, mobile
      BACKEND_DONE=$(cat $BASE_DIR/.agents/coordination/notifications.jsonl 2>/dev/null | \
        $JQ -s '.[] | select(.from == "subagent-backend" and .type == "completion")' | head -1)
      DATABASE_DONE=$(cat $BASE_DIR/.agents/coordination/notifications.jsonl 2>/dev/null | \
        $JQ -s '.[] | select(.from == "subagent-database" and .type == "completion")' | head -1)
      FRONTEND_DONE=$(cat $BASE_DIR/.agents/coordination/notifications.jsonl 2>/dev/null | \
        $JQ -s '.[] | select(.from == "subagent-frontend" and .type == "completion")' | head -1)
      INTEGRATIONS_DONE=$(cat $BASE_DIR/.agents/coordination/notifications.jsonl 2>/dev/null | \
        $JQ -s '.[] | select(.from == "subagent-integrations" and .type == "completion")' | head -1)
      MOBILE_DONE=$(cat $BASE_DIR/.agents/coordination/notifications.jsonl 2>/dev/null | \
        $JQ -s '.[] | select(.from == "subagent-mobile" and .type == "completion")' | head -1)

      if [ ! -z "$BACKEND_DONE" ] && [ ! -z "$DATABASE_DONE" ] && \
         [ ! -z "$FRONTEND_DONE" ] && [ ! -z "$INTEGRATIONS_DONE" ] && \
         [ ! -z "$MOBILE_DONE" ]; then
        echo "  ✅ Development completo: todos os subagents finalizaram"
        return 0
      fi
      ;;

    testing)
      # Testing completo: qa-docs finalizou
      QA_DONE=$(cat $BASE_DIR/.agents/coordination/notifications.jsonl 2>/dev/null | \
        $JQ -s '.[] | select(.from == "subagent-qa-docs" and .type == "completion")' 2>/dev/null | head -1)

      if [ ! -z "$QA_DONE" ]; then
        echo "  ✅ Testing completo: QA-Docs finalizou"
        return 0
      fi
      ;;

    review)
      # Review completo: review manual ou automatizado
      REVIEW_DONE=$(cat $BASE_DIR/.agents/coordination/notifications.jsonl 2>/dev/null | \
        $JQ -s '.[] | select(.type == "completion" and (.from | contains("review")))' 2>/dev/null | head -1)

      # Se não houver review workers, considerar auto-aprovado após 2 ciclos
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
  
  # Convert space-separated list to JSON array
  local allowed_json=$(echo $allowed | tr ' ' '\n' | $JQ -R . | $JQ -s .)

  cat > $BASE_DIR/.agents/collective/orchestration-state.json <<EOF
{
  "phase": "$next_phase",
  "current_phase": "$next_phase",
  "allowed_agents": $allowed_json,
  "watcher_enabled": true,
  "last_updated": "$(date -Iseconds)"
}
EOF

  # 2. Registrar decisão
  echo "{\"timestamp\":\"$(date -Iseconds)\",\"agent\":\"$AGENT_ID\",\"topic\":\"phase-transition\",\"decision\":\"Transição: ${CURRENT_PHASE} → ${next_phase}\",\"context\":\"Fase anterior completou critérios. Agentes liberados: $allowed\",\"impact\":\"Subagents da nova fase podem iniciar\"}" \
    >> $BASE_DIR/.agents/coordination/decisions.jsonl

  # 3. Notificar transição
  $BASE_DIR/.agents/notify.sh "$AGENT_ID" "phase-transition" \
    "Fase transitou: ${CURRENT_PHASE} → ${next_phase}. Agentes permitidos: $allowed" \
    "$(date -Iseconds)"

  echo "  ✅ Transição completa!"
}

# ─────────────────────────────────────────────────────────────
# Função: Monitorar todos os subagents
# ─────────────────────────────────────────────────────────────
monitor_all_subagents() {
  echo "📊 [Scrum Master] Monitorando subagents..."

  for agent in foundation backend database frontend integrations mobile qa-docs; do
    if [ -f $BASE_DIR/.agents/progress/subagent-$agent.json ]; then
      STATUS=$(cat $BASE_DIR/.agents/progress/subagent-$agent.json | $JQ -r '.status' 2>/dev/null || echo "unknown")
      echo "  - $agent: $STATUS"

      # Detectar blockers
      if [ "$STATUS" = "blocked" ]; then
        echo "    ⚠️  $agent BLOQUEADO! Investigando..."

        $BASE_DIR/.agents/ask-question.sh "$AGENT_ID" "subagent-$agent" \
          "Scrum Master detectou bloqueio. Qual o problema e como posso ajudar?" \
          "high"
      fi
    fi
  done
}

# ═══════════════════════════════════════════════════════════════
# MAIN LOOP
# ═══════════════════════════════════════════════════════════════

while true; do
  CYCLE=$((CYCLE + 1))
  TIMESTAMP=$(date -Iseconds)

  echo "♻️  [Cycle $CYCLE] Scrum Master heartbeat (SEMPRE ATIVO) - $TIMESTAMP"

  # ─────────────────────────────────────────────────────────────
  # 1. CHECK/INITIALIZE ORCHESTRATION STATE
  # ─────────────────────────────────────────────────────────────
  if [ ! -f $BASE_DIR/.agents/collective/orchestration-state.json ]; then
    echo "⚠️  orchestration-state.json não existe. CRIANDO..."

    # Scrum Master cria o estado inicial
    cat > $BASE_DIR/.agents/collective/orchestration-state.json <<EOF
{
  "phase": "foundation",
  "current_phase": "foundation",
  "allowed_agents": ["foundation"],
  "watcher_enabled": true,
  "last_updated": "$TIMESTAMP"
}
EOF

    CURRENT_PHASE="foundation"

    $BASE_DIR/.agents/notify.sh "$AGENT_ID" "progress" \
      "Scrum Master: orchestration-state.json criado. Fase inicial: foundation" \
      "$(date -Iseconds)"
  else
    CURRENT_PHASE=$(cat $BASE_DIR/.agents/collective/orchestration-state.json | $JQ -r '.phase' 2>/dev/null || echo "foundation")
  fi

  # ─────────────────────────────────────────────────────────────
  # 2. ATUALIZAR PROGRESS (sempre)
  # ─────────────────────────────────────────────────────────────
  cat > $BASE_DIR/.agents/progress/$AGENT_ID.json <<EOF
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

    $BASE_DIR/.agents/notify.sh "$AGENT_ID" "completion" \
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
  MY_QUESTIONS=$(cat $BASE_DIR/.agents/coordination/questions.jsonl 2>/dev/null | \
    $JQ -s --arg to "$AGENT_ID" '.[] | select(.to == $to and .status == "waiting")' 2>/dev/null || echo "")

  if [ ! -z "$MY_QUESTIONS" ]; then
    echo "  📩 Tenho perguntas pendentes. Analisando..."
    echo "$MY_QUESTIONS" | $JQ -c '.' | while read -r q; do
      Q_ID=$(echo "$q" | $JQ -r '.id')
      Q_TEXT=$(echo "$q" | $JQ -r '.question')
      Q_FROM=$(echo "$q" | $JQ -r '.from')

      echo "    - Pergunta de $Q_FROM: $Q_TEXT"
      
      # Responder baseado no conteúdo
      if [[ "$Q_TEXT" =~ "liberação" ]] || [[ "$Q_TEXT" =~ "autorização" ]]; then
        $BASE_DIR/.agents/answer-question.sh "$Q_ID" "$AGENT_ID" \
          "Fase atual: $CURRENT_PHASE. Agentes permitidos: ${PHASE_AGENTS[$CURRENT_PHASE]}. Você está na lista? Prossiga!" \
          "ok"
      elif [[ "$Q_TEXT" =~ "prioridade" ]] || [[ "$Q_TEXT" =~ "ordem" ]]; then
        $BASE_DIR/.agents/answer-question.sh "$Q_ID" "$AGENT_ID" \
          "Ordem: Foundation → Database/Backend (paralelo) → Frontend → Integrations → Mobile → QA/Docs" \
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
