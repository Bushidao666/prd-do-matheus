#!/bin/bash
# Usage: ./ask-question.sh FROM TO "question text" [priority]
FROM=$1
TO=$2
QUESTION=$3
PRIORITY=${4:-medium}
ID="q-$(date +%s)-$$"

echo "{"id":"$ID","from":"$FROM","to":"$TO","question":"$QUESTION","priority":"$PRIORITY","timestamp":"$(date -Iseconds)","status":"waiting"}" >> .agents/coordination/questions.jsonl

echo "Question ID: $ID"
