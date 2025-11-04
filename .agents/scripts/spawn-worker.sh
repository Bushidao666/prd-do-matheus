#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
REPO_ROOT=$(cd "$SCRIPT_DIR/../.." && pwd)
cd "$REPO_ROOT"

# Usage: scripts/spawn-worker.sh WORKER_ID PROMPT_FILE [TIMEOUT_MS]

WORKER_ID=${1:-}
PROMPT_FILE=${2:-}
TIMEOUT_MS=${3:-1800000}

if [[ -z "${WORKER_ID}" || -z "${PROMPT_FILE}" ]]; then
  echo "Usage: $0 WORKER_ID PROMPT_FILE [TIMEOUT_MS]" >&2
  exit 1
fi

.agents/scripts/spawn-codex.sh "${WORKER_ID}" "$PROMPT_FILE" "$TIMEOUT_MS"
