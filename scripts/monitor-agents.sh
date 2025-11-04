#!/bin/bash
# Agent Progress Monitoring Dashboard

echo "🔍 Monitoring Agent Progress..."

while true; do
  clear
  echo "╔══════════════════════════════════════════════════════════════╗"
  echo "║           AGENT PROGRESS DASHBOARD                           ║"
  echo "║           Round 3 - P0 Blockers Correction                   ║"
  echo "╚══════════════════════════════════════════════════════════════╝"
  echo ""
  echo "Updated: $(date)"
  echo ""

  for agent in frontend-fix-agent mobile-fix-agent backend-test-fix-agent database-setup-agent; do
    if [ -f ".agents/progress/$agent.json" ]; then
      STATUS=$(cat ".agents/progress/$agent.json" | jq -r '.status // "unknown"')
      TASK=$(cat ".agents/progress/$agent.json" | jq -r '.current_task // "N/A"')
      UPDATED=$(cat ".agents/progress/$agent.json" | jq -r '.last_updated // "never"')
      PROGRESS=$(cat ".agents/progress/$agent.json" | jq -r '.progress_percentage // "0"')

      # Color based on status
      case "$STATUS" in
        completed) ICON="✅" ;;
        in_progress|working) ICON="⚙️ " ;;
        error|failed) ICON="❌" ;;
        *) ICON="⏳" ;;
      esac

      echo "$ICON $agent"
      echo "   Status: $STATUS ($PROGRESS%)"
      echo "   Task: $TASK"
      echo "   Updated: $UPDATED"
      echo ""
    else
      echo "⏳ $agent: NOT STARTED"
      echo ""
    fi
  done

  echo "────────────────────────────────────────────────────────────────"
  echo "Press Ctrl+C to exit | Auto-refresh every 10 seconds"

  sleep 10
done
