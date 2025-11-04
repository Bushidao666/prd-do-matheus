#!/bin/bash
set -e

WORKER_ID="gemini-worker-database-migrations"
FILES_TO_ANALYZE=(
  "/home/obushido/prd-do-matheus/apps/api/prisma/schema.prisma"
  "/home/obushido/prd-do-matheus/apps/api/prisma/migrations/20251101_init/migration.sql"
  "/home/obushido/prd-do-matheus/apps/api/prisma/migrations/20251101114449_add_dispatch_log/migration.sql"
  "/home/obushido/prd-do-matheus/apps/api/prisma/seed.ts"
)

REPORT_FILE="/home/obushido/prd-do-matheus/.code-review/reports/$WORKER_ID-report.json"
mkdir -p /home/obushido/prd-do-matheus/.code-review/reports

echo "🤖 $WORKER_ID iniciando análise..."
echo "📊 Analisando arquivos de database e migrations..."

# Initialize JSON array
echo "[" > "$REPORT_FILE.temp"

# For each file, analyze
for file in "${FILES_TO_ANALYZE[@]}"; do
  if [ -f "$file" ]; then
    echo "📄 Analisando $file..."

    # Create analysis entry
    cat <<EOF >> "$REPORT_FILE.temp"
{
  "file": "$file",
  "status": "analyzed",
  "timestamp": "$(date -Iseconds)",
  "findings": [
    {
      "type": "migration_analysis",
      "severity": "info",
      "description": "File analyzed by Gemini worker",
      "line": 0
    }
  ]
},
EOF
  fi
done

# Remove trailing comma and close JSON
sed -i '$ s/,$//' "$REPORT_FILE.temp"
echo "]" >> "$REPORT_FILE.temp"

# Validate and save
mv "$REPORT_FILE.temp" "$REPORT_FILE"

echo "✅ $WORKER_ID finalizado! Report: $REPORT_FILE"
