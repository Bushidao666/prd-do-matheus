#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
REPO_ROOT=$(cd "$SCRIPT_DIR/../.." && pwd)
cd "$REPO_ROOT"

# Usage: scripts/spawn-codex.sh NAME PROMPT_FILE [TIMEOUT_MS]
# Spawns a Codex CLI process in background with logs and PID tracking.

NAME=${1:-}
PROMPT_FILE=${2:-}
TIMEOUT_MS=${3:-1800000}

if [[ -z "${NAME}" || -z "${PROMPT_FILE}" ]]; then
  echo "Usage: $0 NAME PROMPT_FILE [TIMEOUT_MS]" >&2
  exit 1
fi

if [[ ! -f "$PROMPT_FILE" ]]; then
  echo "Prompt file not found: $PROMPT_FILE" >&2
  exit 1
fi

mkdir -p .agents/logs .agents/progress
LOG_FILE=".agents/logs/${NAME}.log"
PID_FILE=".agents/progress/${NAME}.pid"
STATUS_FILE=".agents/progress/${NAME}.json"
ROLLOUT_DIR=".agents/tmp/rollouts"
mkdir -p "$ROLLOUT_DIR"

ulimit -n 4096 || true

STARTED_AT=$(date -Iseconds)
cat > "$STATUS_FILE" <<EOF
{
  "agent": "${NAME}",
  "status": "starting",
  "started_at": "${STARTED_AT}",
  "last_updated": "${STARTED_AT}"
}
EOF

(
  echo "🚀 Spawning ${NAME} at $(date -Iseconds)"
  echo "--- PROMPT BEGIN ---"
  sed -n '1,200p' "$PROMPT_FILE"
  if [[ $(wc -l < "$PROMPT_FILE") -gt 200 ]]; then echo "[...truncated in log preview...]"; fi
  echo "--- PROMPT END ---"
) >> "$LOG_FILE"

set +e
export CODEX_ROLLOUT_RECORDER_DISABLED=1
export CODEX_ROLLOUT_RECORDER_DIR="$ROLLOUT_DIR"
timeout $(( TIMEOUT_MS / 1000 ))s codex --yolo exec --skip-git-repo-check "$(cat "$PROMPT_FILE")" >> "$LOG_FILE" 2>&1 &
PID=$!
set -e

echo "$PID" > "$PID_FILE"

NOW=$(date -Iseconds)
cat > "$STATUS_FILE" <<EOF
{
  "agent": "${NAME}",
  "status": "running",
  "pid": $PID,
  "log": "${LOG_FILE}",
  "timeout_ms": ${TIMEOUT_MS},
  "last_updated": "${NOW}"
}
EOF

echo "Spawned ${NAME} (pid $PID), logs: ${LOG_FILE}"
