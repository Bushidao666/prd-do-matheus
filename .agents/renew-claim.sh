#!/usr/bin/env bash
set -euo pipefail

# Usage: .agents/renew-claim.sh CLAIM_ID AGENT [ttl_seconds] [reason]
CLAIM_ID=${1:-}
AGENT=${2:-}
TTL=${3:-1800}
REASON=${4:-Renewal}

if [[ -z "$CLAIM_ID" || -z "$AGENT" ]]; then
  echo "Usage: $0 CLAIM_ID AGENT [ttl_seconds] [reason]" >&2
  exit 1
fi

if ! [[ $TTL =~ ^[0-9]+$ ]]; then
  echo "TTL must be an integer (seconds)" >&2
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
  echo "Claim $CLAIM_ID is not active; cannot renew." >&2
  exit 1
fi

EVENT_ID="ce-$(date +%s)-$RANDOM"
TS=$(date -Iseconds)
EXPIRES_AT=$(date -Iseconds -u -d "+${TTL} seconds" 2>/dev/null || python3 - <<PY
import datetime
print((datetime.datetime.utcnow() + datetime.timedelta(seconds=$TTL)).isoformat(timespec='seconds'))
PY)

cat >> "$CLAIMS" <<EOF
{"claim_id":"$CLAIM_ID","event_id":"$EVENT_ID","action":"renew","status":"active","from":"$AGENT","resource":"$RESOURCE","timestamp":"$TS","expires_at":"$EXPIRES_AT","ttl_sec":$TTL,"reason":"$REASON"}
EOF

echo "✅ Claim $CLAIM_ID renewed until $EXPIRES_AT"
