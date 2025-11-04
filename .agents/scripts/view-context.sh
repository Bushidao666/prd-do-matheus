#!/usr/bin/env bash
set -euo pipefail

FILE=${1:-all}

case $FILE in
  api|apis)
    cat .agents/shared-context/api-contracts.json | $HOME/.local/bin/jq '.endpoints[] | {id,path,method,status,assigned_to}'
    ;;
  schema|schemas)
    cat .agents/shared-context/schemas.json | $HOME/.local/bin/jq '.tables | keys'
    ;;
  decisions)
    cat .agents/coordination/decisions.jsonl 2>/dev/null | $HOME/.local/bin/jq -s 'sort_by(.timestamp) | reverse | .[0:10]'
    ;;
  all)
    echo "=== API Contracts ==="
    "$0" api
    echo ""
    echo "=== Schemas ==="
    "$0" schema
    echo ""
    echo "=== Recent Decisions ==="
    "$0" decisions
    ;;
  *)
    echo "Usage: $0 [api|schema|decisions|all]"
    exit 1
    ;;
esac
