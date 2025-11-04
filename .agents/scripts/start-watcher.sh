#!/usr/bin/env bash
set -euo pipefail

LOG_DIR=.agents/logs
PIDFILE=.agents/progress/watcher.pid
LOG_FILE=${LOG_DIR}/process-spawn-requests.log

mkdir -p .agents/progress "$LOG_DIR"

if [[ -f "$PIDFILE" ]]; then
  pid=$(cat "$PIDFILE" 2>/dev/null || true)
  if [[ -n "$pid" ]] && ps -p "$pid" >/dev/null 2>&1; then
    echo "Watcher already running (pid $pid). Logs: $LOG_FILE"
    exit 0
  fi
fi

echo "Starting watcher… logs: $LOG_FILE"
nohup bash scripts/process-spawn-requests.sh >> "$LOG_FILE" 2>&1 &
sleep 0.3
if [[ -f "$PIDFILE" ]]; then
  pid=$(cat "$PIDFILE" 2>/dev/null || true)
  echo "Watcher started (pid $pid)."
else
  echo "Watcher failed to write PID file. Check logs: $LOG_FILE" >&2
  exit 1
fi

