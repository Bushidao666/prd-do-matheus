#!/usr/bin/env bash
set -euo pipefail

PIDFILE=.agents/progress/watcher.pid

if [[ ! -f "$PIDFILE" ]]; then
  echo "No watcher PID file found."
  exit 0
fi

pid=$(cat "$PIDFILE" 2>/dev/null || true)
if [[ -z "$pid" ]]; then
  echo "Watcher PID empty; removing pid file."
  rm -f "$PIDFILE"
  exit 0
fi

if ps -p "$pid" >/dev/null 2>&1; then
  echo "Stopping watcher (pid $pid)…"
  kill "$pid" || true
  sleep 0.3
  if ps -p "$pid" >/dev/null 2>&1; then
    echo "Watcher did not stop; forcing…"
    kill -9 "$pid" || true
    sleep 0.2
  fi
else
  echo "Watcher not running; cleaning up PID file."
fi

rm -f "$PIDFILE"
echo "Watcher stopped."

