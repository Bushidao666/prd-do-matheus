#!/usr/bin/env bash
set -euo pipefail

# Usage: .agents/claim.sh AGENT RESOURCE "reason" [ttl_seconds]
AGENT=${1:-}
RESOURCE=${2:-}
REASON=${3:-}
TTL=${4:-1800}

if [[ -z "$AGENT" || -z "$RESOURCE" || -z "$REASON" ]]; then
  echo "Usage: $0 AGENT RESOURCE \"reason\" [ttl_seconds]" >&2
  exit 1
fi

if ! [[ $TTL =~ ^[0-9]+$ ]]; then
  echo "TTL must be an integer (seconds)" >&2
  exit 1
fi

JQ=${JQ:-$HOME/.local/bin/jq}
CLAIMS=.agents/coordination/claims.jsonl
mkdir -p .agents/coordination
touch "$CLAIMS"

ACTIVE_CLAIM=$($JQ -s --arg resource "$RESOURCE" 'map(select(.resource == $resource)) | last | select(.status == "active") | .claim_id' "$CLAIMS" 2>/dev/null || true)

if [[ -n "$ACTIVE_CLAIM" ]]; then
  echo "⚠️  Resource already claimed (claim_id=$ACTIVE_CLAIM). Release or renew before claiming again." >&2
  exit 1
fi

CLAIM_ID="c-$(date +%s)-$RANDOM"
EVENT_ID="ce-$(date +%s)-$RANDOM"
STARTED_AT=$(date -Iseconds)
EXPIRES_AT=$(date -Iseconds -u -d "+${TTL} seconds" 2>/dev/null || python3 - <<PY
import datetime
print((datetime.datetime.utcnow() + datetime.timedelta(seconds=$TTL)).isoformat(timespec='seconds'))
PY)

cat >> "$CLAIMS" <<EOF
{"claim_id":"$CLAIM_ID","event_id":"$EVENT_ID","action":"claim","status":"active","from":"$AGENT","resource":"$RESOURCE","reason":"$REASON","started_at":"$STARTED_AT","expires_at":"$EXPIRES_AT","ttl_sec":$TTL}
EOF

echo "✅ Claim $CLAIM_ID registered for $RESOURCE (expires $EXPIRES_AT)"
