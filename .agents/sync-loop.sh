#!/usr/bin/env bash
set -euo pipefail

# Usage: .agents/sync-loop.sh AGENT_ID [cycles] [sleep_seconds]
AGENT=${1:-agent}
CYCLES=${2:-30}
SLEEP=${3:-120}

JQ=${JQ:-$HOME/.local/bin/jq}
NOTIFS=.agents/coordination/notifications.jsonl
QUEST=.agents/coordination/questions.jsonl
ANSW=.agents/coordination/answers.jsonl
PROG=.agents/progress/${AGENT}.json

mkdir -p .agents/progress

for ((i=1; i<=CYCLES; i++)); do
  TS=$(date -Iseconds)
  echo "[SYNC $i/$CYCLES] $TS — $AGENT"

  # Touch heartbeat
  if [ -f "$PROG" ]; then
    $JQ --arg ts "$TS" '.last_updated = $ts | .status = (.status // "running")' "$PROG" > /tmp/${AGENT}.json 2>/dev/null || true
    [ -f /tmp/${AGENT}.json ] && mv /tmp/${AGENT}.json "$PROG"
  else
    echo "{\"agent\":\"$AGENT\",\"status\":\"running\",\"last_updated\":\"$TS\"}" > "$PROG"
  fi

  # Show pending questions to this agent
  if [ -f "$QUEST" ]; then
    echo "— Pending Qs for $AGENT —"
    grep -F '"to":"'$AGENT'"' "$QUEST" | grep -F '"status":"waiting"' | tail -5 || true
  fi

  # Recent decisions
  [ -f .agents/coordination/decisions.jsonl ] && tail -n 3 .agents/coordination/decisions.jsonl || true

  sleep "$SLEEP"
done

exit 0

