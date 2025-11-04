#!/bin/bash
# Usage: ./notify.sh FROM TYPE "message"
FROM=$1
TYPE=$2
MESSAGE=$3

echo "{"from":"$FROM","type":"$TYPE","message":"$MESSAGE","timestamp":"$(date -Iseconds)"}" >> .agents/coordination/notifications.jsonl

echo "📢 Notification sent: $TYPE"
