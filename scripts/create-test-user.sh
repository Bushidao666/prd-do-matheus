#!/bin/bash

echo "Criando usuário de teste para E2E..."

# Credenciais de teste
EMAIL="admin@example.com"
PASSWORD="admin123456"
NAME="Admin Test"
CPF="12345678900"

# URL do backend
API_URL=${NEXT_PUBLIC_API_BASE_URL:-http://localhost:3000}

# Fazer POST para criar admin
RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "$API_URL/api/auth/register/admin" \
  -H "Content-Type: application/json" \
  -d "{
    \"email\": \"$EMAIL\",
    \"password\": \"$PASSWORD\",
    \"name\": \"$NAME\",
    \"cpf\": \"$CPF\"
  }")

# Separar body e status code
HTTP_BODY=$(echo "$RESPONSE" | head -n -1)
HTTP_CODE=$(echo "$RESPONSE" | tail -n 1)

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "200" ]; then
  echo "✅ Usuário de teste criado com sucesso!"
  echo "$HTTP_BODY" | jq .
elif [ "$HTTP_CODE" = "409" ] || echo "$HTTP_BODY" | grep -q "already exists"; then
  echo "ℹ️  Usuário de teste já existe"
else
  echo "❌ Erro ao criar usuário de teste (HTTP $HTTP_CODE)"
  echo "$HTTP_BODY"
  exit 1
fi
