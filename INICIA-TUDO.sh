#!/bin/bash
set -e

echo "🚀 Fidelidade Sustentável - INICIANDO TUDO!"
echo "=========================================="
echo ""

# 1. Verificar se Docker está rodando
if ! docker ps &>/dev/null; then
    echo "⚠️  Docker precisa de permissão. Execute com sudo ou adicione usuário ao grupo docker:"
    echo "   sudo usermod -aG docker $USER"
    echo "   newgrp docker"
    exit 1
fi

# 2. Parar containers existentes
echo "🧹 Limpando containers antigos..."
docker rm -f fidelidade-postgres 2>/dev/null || true

# 3. Iniciar PostgreSQL
echo "📦 Iniciando PostgreSQL..."
docker run -d \
  --name fidelidade-postgres \
  -e POSTGRES_DB=app \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -p 5432:5432 \
  postgres:16

# 4. Aguardar PostgreSQL
echo "⏳ Aguardando PostgreSQL ficar pronto..."
sleep 5

# Verificar conexão
for i in {1..30}; do
  if docker exec fidelidade-postgres pg_isready -U postgres &>/dev/null; then
    echo "✅ PostgreSQL pronto!"
    break
  fi
  echo -n "."
  sleep 1
done
echo ""

# 5. Gerar Prisma Client
echo "🔧 Gerando Prisma Client..."
cd apps/api
npm run prisma:generate

# 6. Aplicar Migrations
echo "🗄️  Aplicando migrations..."
npx prisma migrate deploy

# 7. Seed
echo "🌱 Populando banco com dados..."
npm run prisma:seed

cd ../..

# 8. Instalar dependências se necessário
echo "📦 Verificando dependências..."
if [ ! -d "node_modules" ]; then
    echo "Instalando dependências root..."
    npm install
fi

if [ ! -d "apps/api/node_modules" ]; then
    echo "Instalando dependências API..."
    cd apps/api && npm install && cd ../..
fi

if [ ! -d "apps/admin/node_modules" ]; then
    echo "Instalando dependências Admin..."
    cd apps/admin && npm install && cd ../..
fi

# 9. Iniciar Backend em background
echo ""
echo "🔥 Iniciando Backend API (porta 3000)..."
cd apps/api
npm run dev > /tmp/backend.log 2>&1 &
BACKEND_PID=$!
echo "Backend PID: $BACKEND_PID"
cd ../..

sleep 3

# 10. Iniciar Frontend em background
echo "🎨 Iniciando Frontend Admin (porta 3001)..."
cd apps/admin
npm run dev > /tmp/frontend.log 2>&1 &
FRONTEND_PID=$!
echo "Frontend PID: $FRONTEND_PID"
cd ../..

# Salvar PIDs
echo "$BACKEND_PID" > /tmp/backend.pid
echo "$FRONTEND_PID" > /tmp/frontend.pid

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
echo "📝 Logs em tempo real:"
echo "  Backend:  tail -f /tmp/backend.log"
echo "  Frontend: tail -f /tmp/frontend.log"
echo ""
echo "🛑 Para parar tudo:"
echo "  ./PARA-TUDO.sh"
echo ""
