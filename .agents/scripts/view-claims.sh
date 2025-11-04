#!/usr/bin/env bash
set -euo pipefail

JQ=${JQ:-$HOME/.local/bin/jq}
CLAIMS=.agents/coordination/claims.jsonl

if [[ ! -f "$CLAIMS" ]]; then
  echo "No claims recorded." >&2
  exit 0
fi

$JQ -s 'group_by(.claim_id) | map(last) | map(select(.status == "active"))' "$CLAIMS" |
  $JQ -r '.[] | "
Claim: \(.claim_id)
  Resource : \(.resource)
  Holder   : \(.from)
  Expires  : \((.expires_at // .timestamp) // "n/a")
  Reason   : \(.reason // "")
"'
