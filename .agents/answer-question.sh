#!/bin/bash
# Usage: ./answer-question.sh QUESTION_ID FROM "answer text"
Q_ID=$1
FROM=$2
ANSWER=$3

# Find the question to mark it as answered
# This is a simple implementation; a more robust one would use jq to edit in place
grep -v ""id":"$Q_ID"" .agents/coordination/questions.jsonl > .agents/coordination/questions.tmp && mv .agents/coordination/questions.tmp .agents/coordination/questions.jsonl
# Re-add the question with status answered (or just remove it)

echo "{"question_id":"$Q_ID","from":"$FROM","answer":"$ANSWER","timestamp":"$(date -Iseconds)"}" >> .agents/coordination/answers.jsonl

echo "✅ Answer recorded for $Q_ID"
