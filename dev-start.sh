#!/bin/bash
set -e

echo "🚀 Fidelidade Sustentável - Setup de Desenvolvimento"
echo "=================================================="
echo ""

# Verificar se Docker está rodando
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker não está rodando!"
    echo "Por favor, inicie o Docker e tente novamente."
    exit 1
fi

echo "✓ Docker está rodando"
echo ""

# Verificar se .env existe
if [ ! -f ".env" ]; then
    echo "❌ Arquivo .env não encontrado!"
    echo "Criando .env a partir do .env.example..."
    cp .env.example .env
    # Configurar DATABASE_URL
    sed -i 's|^DATABASE_URL=$|DATABASE_URL=postgresql://postgres:postgres@localhost:5432/app?schema=public|' .env
    sed -i 's|^JWT_SECRET=change-me-primary-jwt-secret$|JWT_SECRET=dev-jwt-secret-f8e9a7b6c5d4e3f2a1b0c9d8e7f6a5b4|' .env
    sed -i 's|^JWT_REFRESH_SECRET=change-me-refresh-jwt-secret$|JWT_REFRESH_SECRET=dev-refresh-jwt-secret-a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6|' .env
    echo "✓ .env criado e configurado"
    echo ""
fi

echo "✓ .env configurado"
echo ""

# Verificar se PostgreSQL está rodando
echo "📦 Verificando PostgreSQL..."
if ! docker-compose ps postgres | grep -q "Up"; then
    echo "Subindo PostgreSQL..."
    docker-compose up -d postgres

    echo "Aguardando PostgreSQL ficar pronto..."
    for i in {1..30}; do
        if docker-compose exec -T postgres pg_isready -U postgres > /dev/null 2>&1; then
            echo "✓ PostgreSQL pronto!"
            break
        fi
        echo -n "."
        sleep 1
    done
    echo ""
else
    echo "✓ PostgreSQL já está rodando"
fi
echo ""

# Verificar se node_modules existe
if [ ! -d "node_modules" ]; then
    echo "📦 Instalando dependências..."
    npm install
    echo "✓ Dependências instaladas"
    echo ""
else
    echo "✓ Dependências já instaladas"
    echo ""
fi

# Verificar se Prisma Client foi gerado
echo "🔧 Verificando Prisma Client..."
cd apps/api
if [ ! -d "node_modules/.prisma" ]; then
    echo "Gerando Prisma Client..."
    npm run prisma:generate
    echo "✓ Prisma Client gerado"
else
    echo "✓ Prisma Client já existe"
fi
echo ""

# Verificar se migrations foram aplicadas
echo "🗄️  Verificando migrations..."
if ! npm run prisma:migrate > /dev/null 2>&1; then
    echo "Aplicando migrations..."
    npm run prisma:migrate
    echo "✓ Migrations aplicadas"
else
    echo "✓ Migrations já aplicadas"
fi
echo ""

# Perguntar se quer rodar seed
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

echo "=================================================="
echo "✅ Setup completo!"
echo "=================================================="
echo ""
echo "Para rodar o projeto, escolha uma opção:"
echo ""
echo "OPÇÃO 1 - Docker Compose (recomendado):"
echo "  $ docker-compose up"
echo ""
echo "OPÇÃO 2 - Manual (2 terminais):"
echo "  Terminal 1 (Backend):  cd apps/api && npm run dev"
echo "  Terminal 2 (Frontend): cd apps/admin && npm run dev"
echo ""
echo "Acesse:"
echo "  API:    http://localhost:3000"
echo "  Admin:  http://localhost:3001"
echo ""
echo "📚 Veja DEV-SETUP.md para mais informações"
echo ""
