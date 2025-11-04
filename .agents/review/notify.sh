#!/bin/bash
FROM=$1; TYPE=$2; MESSAGE=$3; DETAILS=${4:-""}
echo "{\"from\":\"$FROM\",\"type\":\"$TYPE\",\"message\":\"$MESSAGE\",\"details\":\"$DETAILS\",\"timestamp\":\"$(date -Iseconds)\"}" >> .agents/review/coordination/notifications.jsonl
echo "📢 [$TYPE] $FROM: $MESSAGE"
