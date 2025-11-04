#!/usr/bin/env bash
set -euo pipefail

watch -n 5 '
clear
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║          3-LAYER AGENT COORDINATION DASHBOARD               ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""

echo "📬 PENDING QUESTIONS (last 5):"
tail -n 200 .agents/coordination/questions.jsonl 2>/dev/null | grep '"status":"waiting"' | tail -5 | $HOME/.local/bin/jq -r "'[\(.from) → \(.to)] \(.question)' | .[0:100]" || echo "  None"
echo ""

echo "🚫 ACTIVE BLOCKERS:"
tail -n 200 .agents/coordination/notifications.jsonl 2>/dev/null | grep '"type":"blocker"' | tail -3 | $HOME/.local/bin/jq -r "'[\(.from)] \(.message)'" || echo "  None"
echo ""

echo "✅ RECENT COMPLETIONS (last 5):"
tail -n 200 .agents/coordination/notifications.jsonl 2>/dev/null | grep '"type":"completion"' | tail -5 | $HOME/.local/bin/jq -r "'[\(.from)] \(.message)' | .[0:100]" || echo "  None"
echo ""

echo "📊 AGENT STATUS:"
if [ -f .agents/progress/main-orchestrator.json ]; then
  echo -n "Main Orchestrator: "
  cat .agents/progress/main-orchestrator.json | $HOME/.local/bin/jq -r '"  \(.status) - \(.phase)"'
else
  echo "Main Orchestrator: unknown"
fi
echo ""
echo "Subagents:"
for f in .agents/progress/subagent-*.json 2>/dev/null; do
  [ -f "$f" ] && cat "$f" | $HOME/.local/bin/jq -r '"  \(.agent): \(.status) (\(.current_phase // "n/a"))"'
done || echo "  None active"
echo ""
echo "Codex Workers:"
for f in .agents/progress/codex-*.json 2>/dev/null; do
  [ -f "$f" ] && cat "$f" | $HOME/.local/bin/jq -r '"  \(.agent): \(.status) (\(.progress // "0%"))"'
done || echo "  None active"'
