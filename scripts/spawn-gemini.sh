#!/usr/bin/env bash
set -euo pipefail

# Usage: scripts/spawn-gemini.sh NAME PROMPT_FILE [GEMINI_ARGS...]
# Spawns a Gemini CLI process in background, passing additional args to gemini.

NAME=${1:?Usage: $0 NAME PROMPT_FILE [GEMINI_ARGS...]}
PROMPT_FILE=${2:?Usage: $0 NAME PROMPT_FILE [GEMINI_ARGS...]}

# All arguments after the first two are passed to the gemini command
shift 2
GEMINI_ARGS=("$@")

TIMEOUT_MS=1800000 # 30 minutes default

if [[ ! -f "$PROMPT_FILE" ]]; then
  echo "Error: Prompt file not found: $PROMPT_FILE" >&2
  exit 1
fi

LOG_FILE=".agents/logs/${NAME}.log"
PID_FILE=".agents/progress/${NAME}.pid"
STATUS_FILE=".agents/progress/${NAME}.json"

mkdir -p .agents/logs .agents/progress

STARTED_AT=$(date -Iseconds)

cat > "$STATUS_FILE" <<EOF
{
  "agent": "${NAME}",
  "status": "starting",
  "started_at": "${STARTED_AT}",
  "last_updated": "${STARTED_AT}"
}
EOF

# Start the process in the background
( 
  echo "🚀 Spawning ${NAME} at $(date -Iseconds)"
  echo "--- PROMPT: ${PROMPT_FILE} ---"
  echo "--- ARGS: ${GEMINI_ARGS[*]} ---"
  
  # Pipe the prompt content to the gemini command's stdin
  cat "${PROMPT_FILE}" | timeout $(( TIMEOUT_MS / 1000 ))s gemini "${GEMINI_ARGS[@]}"

) > "${LOG_FILE}" 2>&1 &

PID=$!
echo $PID > "$PID_FILE"

cat > "$STATUS_FILE" <<EOF
{
  "agent": "${NAME}",
  "status": "running",
  "pid": ${PID},
  "log_file": "${LOG_FILE}",
  "prompt_file": "${PROMPT_FILE}",
  "args": "${GEMINI_ARGS[*]}",
  "timeout_ms": ${TIMEOUT_MS},
  "started_at": "${STARTED_AT}",
  "last_updated": "$(date -Iseconds)"
}
EOF

echo "✨ Gemini agent '${NAME}' spawned with PID ${PID}. Args: ${GEMINI_ARGS[*]}. Log: ${LOG_FILE}"
