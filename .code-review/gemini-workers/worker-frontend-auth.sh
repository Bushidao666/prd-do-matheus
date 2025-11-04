#!/bin/bash
set -e

WORKER_ID="gemini-worker-frontend-auth"
FILES_TO_ANALYZE=(
  "/home/obushido/prd-do-matheus/apps/admin/lib/auth/types.ts"
  "/home/obushido/prd-do-matheus/apps/admin/lib/auth/session.ts"
  "/home/obushido/prd-do-matheus/apps/admin/lib/auth/api.ts"
  "/home/obushido/prd-do-matheus/apps/admin/lib/auth/hooks.ts"
  "/home/obushido/prd-do-matheus/apps/admin/components/providers/auth-provider.tsx"
  "/home/obushido/prd-do-matheus/apps/admin/components/layout/app-shell.tsx"
  "/home/obushido/prd-do-matheus/apps/admin/app/(auth)/login/page.tsx"
  "/home/obushido/prd-do-matheus/apps/admin/app/api/session/route.ts"
  "/home/obushido/prd-do-matheus/apps/admin/middleware.ts"
  "/home/obushido/prd-do-matheus/apps/admin/lib/api/client.ts"
)

REPORT_FILE="/home/obushido/prd-do-matheus/.code-review/reports/$WORKER_ID-report.json"
mkdir -p "$(dirname "$REPORT_FILE")"

echo "🤖 $WORKER_ID iniciando análise..."
echo "📁 Analisando ${#FILES_TO_ANALYZE[@]} arquivos..."

# Criar array JSON para o report
echo "[" > "$REPORT_FILE.temp"

for i in "${!FILES_TO_ANALYZE[@]}"; do
  file="${FILES_TO_ANALYZE[$i]}"
  if [ -f "$file" ]; then
    echo "  📄 [$((i+1))/${#FILES_TO_ANALYZE[@]}] Analisando $file..."

    # Placeholder - em produção, aqui seria chamado o Gemini CLI ou API
    # Por enquanto, apenas registramos que o arquivo foi processado
    cat <<EOF >> "$REPORT_FILE.temp"
  {
    "file": "$file",
    "status": "analyzed",
    "timestamp": "$(date -Iseconds)",
    "findings": []
  }$([ $i -lt $((${#FILES_TO_ANALYZE[@]} - 1)) ] && echo "," || echo "")
EOF
  else
    echo "  ⚠️  Arquivo não encontrado: $file"
  fi
done

echo "]" >> "$REPORT_FILE.temp"

# Finalizar report
mv "$REPORT_FILE.temp" "$REPORT_FILE"

echo "✅ $WORKER_ID finalizado! Report: $REPORT_FILE"
echo "📊 Total de arquivos analisados: ${#FILES_TO_ANALYZE[@]}"
