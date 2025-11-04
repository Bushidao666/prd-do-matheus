#!/bin/bash
# Monitor review subagents and workers

clear
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║          REVIEW ORCHESTRATION - LIVE MONITOR                 ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""

echo "📊 SUBAGENTS STATUS:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

for subagent in backend frontend database tests infra; do
  FILE=".agents/progress/subagent-review-${subagent}.json"
  if [ -f "$FILE" ]; then
    STATUS=$(cat "$FILE" | jq -r '.status' 2>/dev/null || echo "unknown")
    PROGRESS=$(cat "$FILE" | jq -r '.progress // "N/A"' 2>/dev/null)
    PHASE=$(cat "$FILE" | jq -r '.phase // "N/A"' 2>/dev/null)
    printf "  %-12s │ %-12s │ %-8s │ %s\n" "review-${subagent}" "$STATUS" "$PROGRESS" "$PHASE"
  else
    printf "  %-12s │ not started\n" "review-${subagent}"
  fi
done

echo ""
echo "🔧 WORKERS STATUS:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

for worker in .agents/progress/review-*-*.json; do
  if [ -f "$worker" ] && [[ ! "$worker" =~ subagent ]]; then
    WORKER_NAME=$(basename "$worker" .json)
    STATUS=$(cat "$worker" | jq -r '.status' 2>/dev/null || echo "unknown")
    PROGRESS=$(cat "$worker" | jq -r '.progress // "N/A"' 2>/dev/null)
    printf "    %-30s │ %-12s │ %s\n" "$WORKER_NAME" "$STATUS" "$PROGRESS"
  fi
done

echo ""
echo "📬 RECENT NOTIFICATIONS (last 5):"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
tail -5 .agents/coordination/notifications.jsonl 2>/dev/null | jq -r '"\(.from) | \(.type) | \(.message // .worker_id)"' || echo "  None"

echo ""
echo "❓ PENDING QUESTIONS:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
cat .agents/coordination/questions.jsonl 2>/dev/null | grep '"status":"waiting"' | tail -3 | jq -r '"\(.from) → \(.to): \(.question)"' || echo "  None"

echo ""
echo "🚫 BLOCKERS:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
cat .agents/coordination/notifications.jsonl 2>/dev/null | grep '"type":"blocker"' | tail -3 | jq -r '"\(.from): \(.message)"' || echo "  None"

echo ""
echo "Last updated: $(date)"
echo ""
echo "Press Ctrl+C to stop monitoring"
