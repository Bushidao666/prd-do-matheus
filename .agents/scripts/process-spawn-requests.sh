#!/usr/bin/env bash
set -euo pipefail

# Watches .agents/coordination/notifications.jsonl for spawn-request entries
# JSON format expected:
# {"from":"subagent-backend","type":"spawn-request","worker_id":"codex-backend-api","prompt_path":"prompts/workers/codex-backend-api.md","timeout_ms":1800000}

JQ=${JQ:-$HOME/.local/bin/jq}
NOTIFS=.agents/coordination/notifications.jsonl
APPLIED=.agents/progress/spawn-requests-applied.txt
TMP_PROMPTS_DIR=.agents/tmp/prompts
PIDFILE=.agents/progress/watcher.pid
mkdir -p .agents/progress .agents/logs .agents/prompts/workers "$TMP_PROMPTS_DIR"
touch "$NOTIFS" "$APPLIED"

# Single-instance guard
if [[ -f "$PIDFILE" ]]; then
  oldpid=$(cat "$PIDFILE" 2>/dev/null || true)
  if [[ -n "$oldpid" ]] && ps -p "$oldpid" >/dev/null 2>&1; then
    echo "🛑 Watcher already running with PID $oldpid" >&2
    exit 0
  fi
fi
echo $$ > "$PIDFILE"
trap 'rm -f "$PIDFILE"' EXIT INT TERM

echo "📡 Processing spawn requests from $NOTIFS (Ctrl+C to stop)"

process_line() {
  local line="$1"
  # Validate JSON
  if ! echo "$line" | $JQ -e . >/dev/null 2>&1; then
    return 0
  fi
  local type
  type=$(echo "$line" | $JQ -r '.type // empty')
  [[ "$type" == "spawn-request" ]] || return 0

  local wid prompt timeout from prompt_inline
  wid=$(echo "$line" | $JQ -r '.worker_id')
  prompt=$(echo "$line" | $JQ -r '.prompt_path // empty')
  timeout=$(echo "$line" | $JQ -r '.timeout_ms // 1800000')
  from=$(echo "$line" | $JQ -r '.from // "unknown"')
  prompt_inline=$(echo "$line" | $JQ -r '.prompt_inline // empty')

  if [[ -f .agents/collective/orchestration-state.json ]]; then
    local allowed raw_allowed requester
    raw_allowed=$(cat .agents/collective/orchestration-state.json | $JQ -r '.allowed_agents[]?' 2>/dev/null || true)
    requester="$from"
    if [[ "$requester" == subagent-* ]]; then
      requester=${requester#subagent-}
    fi
    if [[ "$requester" == codex-* ]]; then
      requester=${requester#codex-}
    fi
    if [[ -n "$raw_allowed" && "$requester" != "unknown" ]]; then
      if ! echo "$raw_allowed" | grep -Fxq "$requester"; then
        echo "⏸️  Skipping spawn-request $wid from $from (not allowed in current phase)"
        return 0
      fi
    fi
  fi

  if grep -q "^${wid}$" "$APPLIED"; then
    echo "⏭️  Already spawned: $wid"
    return 0
  fi
  if [[ -z "$wid" ]]; then
    echo "⚠️  Invalid spawn-request (missing worker_id)"
    return 0
  fi
  if [[ -n "$prompt_inline" && -z "$prompt" ]]; then
    prompt="$TMP_PROMPTS_DIR/${wid}.md"
    printf '%s\n' "$prompt_inline" > "$prompt"
    echo "📝 Wrote inline prompt to $prompt"
  fi
  if [[ -z "$prompt" ]]; then
    echo "⚠️  Missing prompt_path and no prompt_inline provided for $wid"
    return 0
  fi
  if [[ ! -f "$prompt" ]]; then
    # Try resolving alternate location if user moved prompts under .agents/
    alt="${prompt/prompts\/.agents\/prompts}"
    if [[ -f "$alt" ]]; then
      prompt="$alt"
      echo "🔎 Resolved prompt to $prompt"
    else
      echo "⚠️  Prompt path not found: $prompt"
      return 0
    fi
  fi

  echo "🚀 Spawning worker $wid from $from using $prompt"
  scripts/spawn-worker.sh "$wid" "$prompt" "$timeout"
  echo "$wid" >> "$APPLIED"
}

# Read existing lines first (idempotent)
while IFS= read -r line; do
  process_line "$line"
done < "$NOTIFS"

# Tail for new ones
tail -n 0 -F "$NOTIFS" | while IFS= read -r line; do
  process_line "$line"
done
