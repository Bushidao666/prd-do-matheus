#!/usr/bin/env bash
set -euo pipefail

# Usage: scripts/set-phase.sh PHASE [--agents "csv,list"] [--enable-watcher|--disable-watcher] [--reset-history]

PHASE=${1:-}
shift || true

if [[ -z "$PHASE" ]]; then
  echo "Usage: $0 PHASE --agents \"agent1,agent2\" [--enable-watcher|--disable-watcher] [--reset-history]" >&2
  exit 1
fi

AGENTS_CSV=""
ENABLE_WATCHER=""
RESET_HISTORY=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --agents)
      AGENTS_CSV="${2:-}"
      shift 2
      ;;
    --enable-watcher)
      ENABLE_WATCHER=true
      shift 1
      ;;
    --disable-watcher)
      ENABLE_WATCHER=false
      shift 1
      ;;
    --reset-history)
      RESET_HISTORY=true
      shift 1
      ;;
    *)
      echo "Unknown option: $1" >&2
      exit 1
      ;;
  esac
done

JQ=${JQ:-$HOME/.local/bin/jq}
STATE=.agents/collective/orchestration-state.json
NOTIFS=.agents/coordination/notifications.jsonl
QUEST=.agents/coordination/questions.jsonl
ANSW=.agents/coordination/answers.jsonl
APPLIED=.agents/progress/spawn-requests-applied.txt

mkdir -p .agents/collective .agents/coordination .agents/progress .agents/logs
touch "$STATE" "$NOTIFS" "$APPLIED"

# Default set of active agents (mechanic sem limites)
DEFAULT_AGENTS=(
  "scrum-master"
  "foundation"
  "backend"
  "database"
  "frontend"
  "integrations"
  "mobile"
  "qa-docs"
  "review-backend"
  "review-frontend"
  "review-fullstack"
  "review-database"
  "review-infra"
  "review-tests"
  "review-qa"
)

# Build allowed_agents array (agora sempre amplia para todos por padrão)
IFS=',' read -r -a AGENTS_ARR <<< "${AGENTS_CSV}"
NEW_AGENTS=()
if [[ ${#AGENTS_ARR[@]} -gt 0 ]]; then
  for a in "${AGENTS_ARR[@]}"; do
    [[ -z "$a" ]] && continue
    a_trimmed=$(echo "$a" | xargs)
    NEW_AGENTS+=("$a_trimmed")
  done
fi

# Se não especificado, usamos o conjunto completo para evitar bloqueios
if [[ ${#NEW_AGENTS[@]} -eq 0 ]]; then
  NEW_AGENTS=("${DEFAULT_AGENTS[@]}")
fi

# Garantir que scrum-master esteja presente
FOUND_SCRUM=false
for a in "${NEW_AGENTS[@]}"; do
  if [[ "$a" == "scrum-master" ]]; then
    FOUND_SCRUM=true
    break
  fi
done
if [[ "$FOUND_SCRUM" == false ]]; then
  NEW_AGENTS=("scrum-master" "${NEW_AGENTS[@]}")
fi

WATCHER_ENABLED=false
if [[ "$ENABLE_WATCHER" == true ]]; then
  WATCHER_ENABLED=true
elif [[ "$ENABLE_WATCHER" == false ]]; then
  WATCHER_ENABLED=false
else
  # default: keep current state if exists, else false
  if [[ -f "$STATE" ]]; then
    WATCHER_ENABLED=$(cat "$STATE" | $JQ -r '.watcher_enabled // false')
  fi
fi

TS=$(date -Iseconds)

cat > "$STATE" <<EOF
{
  "phase": "${PHASE}",
  "current_phase": "${PHASE}",
  "allowed_agents": $(printf '%s\n' "${NEW_AGENTS[@]}" | $JQ -R . | $JQ -s .),
  "watcher_enabled": ${WATCHER_ENABLED},
  "updated_at": "${TS}"
}
EOF

# Reset applied spawn list
echo -n > "$APPLIED"

# Optionally reset coordination streams (archive old)
if [[ "$RESET_HISTORY" == true ]]; then
  for f in "$NOTIFS" "$QUEST" "$ANSW"; do
    [[ -f "$f" ]] || continue
    mv "$f" "${f%.jsonl}.${TS}.jsonl" || true
    : > "$f"
  done
fi

# Emit phase-transition notification
echo "{\"from\":\"scrum-master\",\"type\":\"phase-transition\",\"phase\":\"${PHASE}\",\"message\":\"Phase changed to ${PHASE}. Agents: ${NEW_AGENTS[*]}. Watcher: ${WATCHER_ENABLED}.\",\"timestamp\":\"${TS}\"}" >> "$NOTIFS"

# Manage watcher
if [[ "$WATCHER_ENABLED" == true ]]; then
  bash scripts/start-watcher.sh
else
  bash scripts/stop-watcher.sh || true
fi

echo "Phase ${PHASE} set."
