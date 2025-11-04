#!/bin/bash
Q_ID=$1; FROM=$2; ANSWER=$3
echo "{\"question_id\":\"$Q_ID\",\"from\":\"$FROM\",\"answer\":\"$ANSWER\",\"timestamp\":\"$(date -Iseconds)\"}" >> .agents/review/coordination/answers.jsonl
echo "✅ Answered: $Q_ID"
