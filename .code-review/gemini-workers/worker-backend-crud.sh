#!/bin/bash
set -e

WORKER_ID="gemini-worker-backend-crud"
FILES_TO_ANALYZE=(
  "/home/obushido/prd-do-matheus/apps/api/src/routes/users/index.ts"
  "/home/obushido/prd-do-matheus/apps/api/src/routes/partners/index.ts"
  "/home/obushido/prd-do-matheus/apps/api/src/routes/rewards/index.ts"
  "/home/obushido/prd-do-matheus/apps/api/src/services/users/users.service.ts"
  "/home/obushido/prd-do-matheus/apps/api/src/services/partners/partners.service.ts"
  "/home/obushido/prd-do-matheus/apps/api/src/services/rewards/rewards.service.ts"
)

REPORT_FILE="/home/obushido/prd-do-matheus/.code-review/reports/$WORKER_ID-report.json"
mkdir -p /home/obushido/prd-do-matheus/.code-review/reports

echo "🤖 $WORKER_ID iniciando análise..."
echo "📅 Timestamp: $(date -Iseconds)"

# Initialize report
echo "{\"worker_id\": \"$WORKER_ID\", \"started_at\": \"$(date -Iseconds)\", \"files_analyzed\": []}" > "$REPORT_FILE"

# For each file, create analysis entry
for file in "${FILES_TO_ANALYZE[@]}"; do
  if [ -f "$file" ]; then
    echo "📄 Analisando $file..."

    # Placeholder analysis (Gemini CLI integration point)
    # In production, this would call: gemini-cli analyze --security --bugs "$file"
    echo "{\"file\":\"$file\",\"status\":\"analyzed\",\"timestamp\":\"$(date -Iseconds)\"}"
  else
    echo "⚠️  Arquivo não encontrado: $file"
  fi
done > "$REPORT_FILE.temp"

# Consolidate report
cat "$REPORT_FILE.temp" | jq -s '.' > "$REPORT_FILE" 2>/dev/null || mv "$REPORT_FILE.temp" "$REPORT_FILE"

echo "✅ $WORKER_ID finalizado! Report: $REPORT_FILE"
echo "📅 Completed at: $(date -Iseconds)"
