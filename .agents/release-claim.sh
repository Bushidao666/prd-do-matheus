#!/usr/bin/env bash
set -euo pipefail

# Usage: .agents/release-claim.sh CLAIM_ID AGENT "reason"
CLAIM_ID=${1:-}
AGENT=${2:-}
REASON=${3:-Release completed}

if [[ -z "$CLAIM_ID" || -z "$AGENT" ]]; then
  echo "Usage: $0 CLAIM_ID AGENT \"reason\"" >&2
  exit 1
fi

JQ=${JQ:-$HOME/.local/bin/jq}
CLAIMS=.agents/coordination/claims.jsonl

if [[ ! -f "$CLAIMS" ]]; then
  echo "No claims file found." >&2
  exit 1
fi

LAST_EVENT=$($JQ -s --arg id "$CLAIM_ID" 'map(select(.claim_id == $id)) | last' "$CLAIMS")

if [[ -z "$LAST_EVENT" || "$LAST_EVENT" == "null" ]]; then
  echo "Claim $CLAIM_ID not found." >&2
  exit 1
fi

STATUS=$(echo "$LAST_EVENT" | $JQ -r '.status')
RESOURCE=$(echo "$LAST_EVENT" | $JQ -r '.resource')

if [[ "$STATUS" != "active" ]]; then
  echo "Claim $CLAIM_ID is already released or inactive." >&2
  exit 1
fi

EVENT_ID="ce-$(date +%s)-$RANDOM"
TS=$(date -Iseconds)

cat >> "$CLAIMS" <<EOF
{"claim_id":"$CLAIM_ID","event_id":"$EVENT_ID","action":"release","status":"released","from":"$AGENT","resource":"$RESOURCE","timestamp":"$TS","reason":"$REASON"}
EOF

echo "✅ Claim $CLAIM_ID released by $AGENT"
