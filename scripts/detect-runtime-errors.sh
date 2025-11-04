#!/bin/bash

echo "======================================"
echo "DETECÇÃO AUTOMÁTICA DE RUNTIME ERRORS"
echo "======================================"
echo ""

ERRORS_FOUND=0

# 1. Check for SelectItem with empty values
echo "1. Verificando SelectItem com value vazio..."
EMPTY_SELECT=$(grep -rn "SelectItem.*value=\"\"" apps/admin/app apps/admin/components 2>/dev/null | wc -l)
if [ "$EMPTY_SELECT" -gt 0 ]; then
  echo "   ❌ Encontrado $EMPTY_SELECT SelectItem com value vazio:"
  grep -rn "SelectItem.*value=\"\"" apps/admin/app apps/admin/components 2>/dev/null
  ERRORS_FOUND=$((ERRORS_FOUND + 1))
else
  echo "   ✅ Nenhum SelectItem com value vazio"
fi
echo ""

# 2. Check for unsafe type assertions
echo "2. Verificando type assertions inseguros (as string sem validação)..."
UNSAFE_ASSERTIONS=$(grep -rn "as string" apps/admin --include="*.tsx" --include="*.ts" | grep -v "// safe" | wc -l)
if [ "$UNSAFE_ASSERTIONS" -gt 0 ]; then
  echo "   ⚠️  Encontrado $UNSAFE_ASSERTIONS possíveis type assertions inseguros"
  echo "   (Verifique se há validação antes do cast)"
else
  echo "   ✅ Nenhum type assertion suspeito"
fi
echo ""

# 3. Check for FileReader without type guards
echo "3. Verificando FileReader sem type guard..."
FILES_WITH_FILEREADER=$(grep -l "FileReader" apps/admin/components/*.tsx apps/admin/app/**/*.tsx 2>/dev/null)
if [ -n "$FILES_WITH_FILEREADER" ]; then
  for file in $FILES_WITH_FILEREADER; do
    if ! grep -q "typeof.*result.*string" "$file"; then
      echo "   ⚠️  $file usa FileReader mas pode não ter type guard"
      ERRORS_FOUND=$((ERRORS_FOUND + 1))
    fi
  done
  if [ "$ERRORS_FOUND" -eq 0 ]; then
    echo "   ✅ Todos FileReader com type guard"
  fi
else
  echo "   ✅ Nenhum FileReader encontrado"
fi
echo ""

# 4. Check for missing null checks on optional properties
echo "4. Verificando uso direto de propriedades opcionais sem null check..."
OPTIONAL_ACCESS=$(grep -rn "\\.role" apps/admin/app --include="*.tsx" --include="*.ts" | grep -v "user?.role" | grep -v "if.*role" | grep -v "role:" | wc -l)
if [ "$OPTIONAL_ACCESS" -gt 0 ]; then
  echo "   ⚠️  Encontrado $OPTIONAL_ACCESS possíveis acessos diretos a propriedades opcionais"
  echo "   (Verifique se há validação antes do acesso)"
else
  echo "   ✅ Propriedades opcionais parecem protegidas"
fi
echo ""

# 5. Run TypeScript compilation check
echo "5. Verificando erros de TypeScript..."
cd apps/admin
PROD_ERRORS=$(npx tsc --noEmit 2>&1 | grep "error TS" | grep -v "__tests__" | wc -l)
TEST_ERRORS=$(npx tsc --noEmit 2>&1 | grep "error TS" | grep "__tests__" | wc -l)

if [ "$PROD_ERRORS" -gt 0 ]; then
  echo "   ❌ $PROD_ERRORS erros de TypeScript em código de produção:"
  npx tsc --noEmit 2>&1 | grep "error TS" | grep -v "__tests__" | head -20
  ERRORS_FOUND=$((ERRORS_FOUND + 1))
else
  echo "   ✅ Nenhum erro de TypeScript em código de produção"
fi

if [ "$TEST_ERRORS" -gt 0 ]; then
  echo "   ⚠️  $TEST_ERRORS erros de TypeScript em testes (não afetam produção)"
fi
cd ../..
echo ""

# 6. Check for missing imports
echo "6. Verificando imports não resolvidos..."
MISSING_IMPORTS=$(grep -rn "import.*from.*@/" apps/admin/app --include="*.tsx" --include="*.ts" | grep -o "@/[^'\"]*" | sort -u)
for import_path in $MISSING_IMPORTS; do
  # Convert @/ to apps/admin/
  file_path="apps/admin/${import_path#@/}"

  # Check if file exists with .ts, .tsx, or as directory with index
  if [ ! -f "$file_path.ts" ] && [ ! -f "$file_path.tsx" ] && [ ! -f "$file_path/index.ts" ] && [ ! -f "$file_path/index.tsx" ]; then
    echo "   ⚠️  Possível import não resolvido: $import_path"
  fi
done
echo "   ✅ Verificação de imports concluída"
echo ""

# 7. Check for environment variables used without fallback
echo "7. Verificando variáveis de ambiente sem fallback..."
ENV_USAGE=$(grep -rn "process\.env\." apps/admin --include="*.tsx" --include="*.ts" | grep -v "||" | grep -v "??" | wc -l)
if [ "$ENV_USAGE" -gt 0 ]; then
  echo "   ⚠️  Encontrado $ENV_USAGE usos de process.env sem fallback"
  echo "   (Isso pode causar undefined em runtime)"
else
  echo "   ✅ Variáveis de ambiente com fallback adequado"
fi
echo ""

# Summary
echo "======================================"
echo "RESUMO DA VARREDURA"
echo "======================================"
if [ "$ERRORS_FOUND" -gt 0 ]; then
  echo "❌ $ERRORS_FOUND tipos de erros encontrados"
  echo "Revise os itens marcados com ❌ acima"
  exit 1
else
  echo "✅ Nenhum erro crítico encontrado!"
  echo "⚠️  Revise os avisos marcados com ⚠️"
  exit 0
fi
