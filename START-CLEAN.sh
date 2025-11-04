#!/bin/bash
set -e

echo "🧹 LIMPEZA COMPLETA + START"
echo "============================"
echo ""

# Matar processos
echo "Parando processos antigos..."
pkill -f "next dev" 2>/dev/null || true
pkill -f "npm run dev" 2>/dev/null || true
sleep 2

# Limpar cache Next.js
echo "Limpando cache do Next.js..."
rm -rf apps/admin/.next
rm -rf apps/admin/node_modules/.cache 2>/dev/null || true

# Limpar cache do API
rm -rf apps/api/.turbo 2>/dev/null || true
rm -rf .turbo 2>/dev/null || true

echo ""
echo "✅ Cache limpo!"
echo ""

# Restart PostgreSQL se necessário
if ! docker ps | grep -q fidelidade-postgres; then
    echo "PostgreSQL não está rodando. Iniciando..."
    docker run -d \
      --name fidelidade-postgres \
      -e POSTGRES_DB=app \
      -e POSTGRES_USER=postgres \
      -e POSTGRES_PASSWORD=postgres \
      -p 5432:5432 \
      postgres:16

    sleep 5
fi

# Verificar se migrations foram aplicadas
echo "Verificando migrations..."
cd apps/api

# Tentar aplicar migrations
if ! npx prisma migrate deploy 2>/dev/null; then
    echo "Aplicando migrations..."
    npm run prisma:generate
    npx prisma migrate deploy
    npm run prisma:seed
fi

cd ../..

# Iniciar Backend
echo ""
echo "🔥 Iniciando Backend (porta 3000)..."
cd apps/api
npm run dev > /tmp/backend.log 2>&1 &
BACKEND_PID=$!
echo $BACKEND_PID > /tmp/backend.pid
echo "Backend PID: $BACKEND_PID"
cd ../..

sleep 3

# Iniciar Frontend
echo "🎨 Iniciando Frontend (porta 3001)..."
cd apps/admin
npm run dev > /tmp/frontend.log 2>&1 &
FRONTEND_PID=$!
echo $FRONTEND_PID > /tmp/frontend.pid
echo "Frontend PID: $FRONTEND_PID"
cd ../..

sleep 5

echo ""
echo "============================================="
echo "🎉 APLICAÇÃO RODANDO!"
echo "============================================="
echo ""
echo "📊 Status:"
echo "  Backend:  PID $BACKEND_PID (porta 3000)"
echo "  Frontend: PID $FRONTEND_PID (porta 3001)"
echo ""
echo "🌐 Acesse:"
echo "  Frontend: http://localhost:3001"
echo "  Backend:  http://localhost:3000"
echo ""
echo "👤 Login:"
echo "  Email: admin@fidelidade.com"
echo "  Senha: Admin123!"
echo ""
echo "📝 Logs:"
echo "  tail -f /tmp/backend.log /tmp/frontend.log"
echo ""
echo "Se ainda houver erro de middleware:"
echo "  1. Aguarde 10 segundos para o Next.js rebuild"
echo "  2. Refresh a página (Ctrl+Shift+R)"
echo "  3. Se persistir, rode: rm -rf apps/admin/.next && pkill -f 'next dev' && ./START-CLEAN.sh"
echo ""
