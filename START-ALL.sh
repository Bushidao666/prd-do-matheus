#!/bin/bash
set -e

echo "🚀 Fidelidade Sustentável - INICIANDO TUDO!"
echo "=========================================="
echo ""

# 1. Iniciar PostgreSQL com Docker
echo "📦 Iniciando PostgreSQL com Docker..."
docker rm -f fidelidade-postgres 2>/dev/null || true
docker run -d \
  --name fidelidade-postgres \
  -e POSTGRES_DB=app \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -p 5432:5432 \
  postgres:16

echo "⏳ Aguardando PostgreSQL ficar pronto..."
sleep 5

# Testar conexão
for i in {1..30}; do
  if PGPASSWORD=postgres psql -h localhost -U postgres -d app -c "SELECT 1;" > /dev/null 2>&1; then
    echo "✅ PostgreSQL pronto!"
    break
  fi
  echo -n "."
  sleep 1
done
echo ""

# 2. Gerar Prisma Client
echo "🔧 Gerando Prisma Client..."
cd apps/api
npm run prisma:generate

# 3. Resetar e Aplicar Migrations
echo "🗄️  Resetando e aplicando migrations..."
npx prisma migrate reset --force --skip-seed

# 4. Seed (popular dados)
echo "🌱 Populando banco com dados de teste..."
npm run prisma:seed

cd ../..

echo ""
echo "=========================================="
echo "✅ SETUP COMPLETO!"
echo "=========================================="
echo ""
echo "Agora vou iniciar Backend e Frontend em background..."
echo ""

# 5. Iniciar Backend em background
echo "🔥 Iniciando Backend API (porta 3000)..."
cd apps/api
npm run dev > /tmp/backend.log 2>&1 &
BACKEND_PID=$!
echo "Backend PID: $BACKEND_PID"
cd ../..

sleep 3

# 6. Iniciar Frontend em background
echo "🎨 Iniciando Frontend Admin (porta 3001)..."
cd apps/admin
npm run dev > /tmp/frontend.log 2>&1 &
FRONTEND_PID=$!
echo "Frontend PID: $FRONTEND_PID"
cd ..

echo ""
echo "=========================================="
echo "🎉 TUDO RODANDO!"
echo "=========================================="
echo ""
echo "📊 Processos:"
echo "  Backend:  PID $BACKEND_PID (porta 3000)"
echo "  Frontend: PID $FRONTEND_PID (porta 3001)"
echo ""
echo "🌐 Acesse:"
echo "  API:    http://localhost:3000"
echo "  Admin:  http://localhost:3001"
echo ""
echo "👤 Login:"
echo "  Email: admin@fidelidade.com"
echo "  Senha: Admin123!"
echo ""
echo "📝 Logs:"
echo "  Backend:  tail -f /tmp/backend.log"
echo "  Frontend: tail -f /tmp/frontend.log"
echo ""
echo "🛑 Para parar:"
echo "  kill $BACKEND_PID $FRONTEND_PID"
echo "  docker stop fidelidade-postgres"
echo ""
