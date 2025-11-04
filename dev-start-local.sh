#!/bin/bash
set -e

echo "🚀 Fidelidade Sustentável - Setup Local (SEM Docker)"
echo "===================================================="
echo ""
echo "⚠️  ATENÇÃO: Este script assume que você tem PostgreSQL instalado localmente no WSL"
echo ""

# Verificar se PostgreSQL está instalado
if ! command -v psql &> /dev/null; then
    echo "❌ PostgreSQL não está instalado no WSL!"
    echo ""
    echo "Para instalar PostgreSQL no Ubuntu/WSL:"
    echo "  sudo apt update"
    echo "  sudo apt install postgresql postgresql-contrib"
    echo "  sudo service postgresql start"
    echo ""
    exit 1
fi

echo "✓ PostgreSQL está instalado"
echo ""

# Verificar se PostgreSQL está rodando
if ! sudo service postgresql status | grep -q "online"; then
    echo "Iniciando PostgreSQL..."
    sudo service postgresql start
    sleep 2
fi

echo "✓ PostgreSQL está rodando"
echo ""

# Verificar se banco 'app' existe
echo "📦 Verificando banco de dados..."
if ! sudo -u postgres psql -lqt | cut -d \| -f 1 | grep -qw app; then
    echo "Criando banco 'app'..."
    sudo -u postgres psql -c "CREATE DATABASE app;"
    echo "Criando usuário 'postgres' (se não existir)..."
    sudo -u postgres psql -c "ALTER USER postgres WITH PASSWORD 'postgres';" || true
    echo "✓ Banco criado"
else
    echo "✓ Banco 'app' já existe"
fi
echo ""

# Verificar se .env existe
if [ ! -f ".env" ]; then
    echo "Criando .env..."
    cp .env.example .env
    # Ajustar DATABASE_URL para conexão local
    sed -i 's|^DATABASE_URL=.*|DATABASE_URL=postgresql://postgres:postgres@localhost:5432/app?schema=public|' .env
    sed -i 's|^JWT_SECRET=change-me-primary-jwt-secret$|JWT_SECRET=dev-jwt-secret-f8e9a7b6c5d4e3f2a1b0c9d8e7f6a5b4|' .env
    sed -i 's|^JWT_REFRESH_SECRET=change-me-refresh-jwt-secret$|JWT_REFRESH_SECRET=dev-refresh-jwt-secret-a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6|' .env
    echo "✓ .env criado e configurado"
else
    echo "✓ .env já existe"
fi
echo ""

# Verificar node_modules
if [ ! -d "node_modules" ]; then
    echo "📦 Instalando dependências..."
    npm install
    echo "✓ Dependências instaladas"
else
    echo "✓ Dependências já instaladas"
fi
echo ""

# Setup Prisma
echo "🔧 Configurando Prisma..."
cd apps/api

if [ ! -d "node_modules/.prisma" ]; then
    echo "Gerando Prisma Client..."
    npm run prisma:generate
    echo "✓ Prisma Client gerado"
else
    echo "✓ Prisma Client já existe"
fi
echo ""

echo "🗄️  Aplicando migrations..."
npm run prisma:migrate
echo "✓ Migrations aplicadas"
echo ""

# Perguntar sobre seed
echo "🌱 Deseja popular o banco com dados de teste? (s/n)"
read -p "> " run_seed

if [[ $run_seed =~ ^[Ss]$ ]]; then
    echo "Rodando seed..."
    npm run prisma:seed
    echo ""
    echo "✓ Seed executado com sucesso!"
    echo ""
    echo "👤 Usuários criados:"
    echo "   Admin:   admin@fidelidade.com / Admin123!"
    echo "   Partner: partner@empresa.com / Partner123!"
    echo "   Member:  member@email.com / Member123!"
    echo ""
fi

cd ../..

echo "===================================================="
echo "✅ Setup completo!"
echo "===================================================="
echo ""
echo "Para rodar o projeto, abra 2 terminais:"
echo ""
echo "TERMINAL 1 - Backend API:"
echo "  cd apps/api"
echo "  npm run dev"
echo ""
echo "TERMINAL 2 - Frontend Admin:"
echo "  cd apps/admin"
echo "  npm run dev"
echo ""
echo "Depois acesse:"
echo "  API:    http://localhost:3000"
echo "  Admin:  http://localhost:3001"
echo ""
echo "Login: admin@fidelidade.com / Admin123!"
echo ""
