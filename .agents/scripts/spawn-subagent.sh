#!/usr/bin/env bash
set -euo pipefail

#!/usr/bin/env bash
set -euo pipefail

# Usage: scripts/spawn-subagent.sh NAME

SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
REPO_ROOT=$(cd "$SCRIPT_DIR/../.." && pwd)
cd "$REPO_ROOT"

NAME=${1:-}
if [[ -z "${NAME}" ]]; then
  echo "Usage: $0 NAME" >&2
  exit 1
fi

PROMPT_FILE=".agents/prompts/subagents/${NAME}.md"
if [[ ! -f "$PROMPT_FILE" ]]; then
  echo "Subagent prompt not found: $PROMPT_FILE" >&2
  exit 1
fi

.agents/scripts/spawn-codex.sh "subagent-${NAME}" "$PROMPT_FILE" 1800000
