#!/bin/bash

# Simple dashboard to monitor the agent system.

watch -n 5 '
clear

echo "================================================================================="
echo "= 🤖 GEMINI AGENT ORCHESTRATION DASHBOARD  - $(date +"%Y-%m-%d %H:%M:%S") ="
echo "================================================================================="


# --- AGENT STATUS ---
echo ""
echo "📊 AGENT STATUS:"

# Function to display status for a category of agents
show_agent_status() {
    local pattern=$1
    local title=$2
    echo ""
    echo "  $title:"
    
    local count=0
    for f in .agents/progress/$pattern*.json 2>/dev/null; do
        [ -f "$f" ] || continue
        local agent_name=$(jq -r ".agent" "$f")
        local status=$(jq -r ".status" "$f")
        local progress=$(jq -r ".progress // '--'" "$f")
        printf "    - %-30s | Status: %-15s | Progress: %s\n" "$agent_name" "$status" "$progress"
        count=$((count+1))
    done
    
    if [ $count -eq 0 ]; then
        echo "    (No agents active)"
    fi
}

show_agent_status "main-orchestrator" "Orchestrator"
show_agent_status "subagent-" "Sub-Agents"
show_agent_status "codex-" "Workers"


# --- COMMUNICATION LOGS ---
echo ""
echo ""
echo "📡 COMMUNICATION LOGS:"

# Function to display recent lines from a log file
show_log() {
    local file=$1
    local title=$2
    local lines=${3:-5}
    echo ""
    echo "  $title (last $lines):"
    if [ -f "$file" ]; then
        tail -n $lines "$file" | jq -r ". | \"    [" + .timestamp + "] [" + .from + "] \" + .message" 2>/dev/null || tail -n $lines "$file" | sed 's/^/    /'
    else
        echo "    (No log file)"
    fi
}

show_log ".agents/coordination/notifications.jsonl" "Notifications"
show_log ".agents/coordination/questions.jsonl" "Pending Questions" 
show_log ".agents/coordination/decisions.jsonl" "Decisions"


echo ""
echo "================================================================================="
echo "Monitoring active. Press Ctrl+C to stop."
'