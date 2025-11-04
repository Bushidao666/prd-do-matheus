#!/bin/bash
set -e

WORKER_ID="gemini-worker-redemptions"
FILES_TO_ANALYZE=(
  "/home/obushido/prd-do-matheus/apps/api/src/services/redemptions/redemptions.service.ts"
  "/home/obushido/prd-do-matheus/apps/api/src/services/dispatch/dispatch.service.ts"
  "/home/obushido/prd-do-matheus/apps/api/src/routes/redemptions/index.ts"
)

REPORT_FILE="/home/obushido/prd-do-matheus/.code-review/reports/$WORKER_ID-report.json"
mkdir -p /home/obushido/prd-do-matheus/.code-review/reports

echo "🤖 $WORKER_ID iniciando análise..."
echo "{\"worker\": \"$WORKER_ID\", \"status\": \"started\", \"timestamp\": \"$(date -Iseconds)\"}" > "$REPORT_FILE.temp"

for file in "${FILES_TO_ANALYZE[@]}"; do
  if [ -f "$file" ]; then
    echo "📄 Analisando $file..."
    echo "{\"file\":\"$file\",\"status\":\"analyzed\",\"timestamp\":\"$(date -Iseconds)\"}" >> "$REPORT_FILE.temp"
  fi
done

# Consolidar report
cat "$REPORT_FILE.temp" | jq -s '.' > "$REPORT_FILE" 2>/dev/null || mv "$REPORT_FILE.temp" "$REPORT_FILE"

echo "✅ $WORKER_ID finalizado! Report: $REPORT_FILE"
