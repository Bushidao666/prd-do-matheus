# 🚀 Guia de Setup para Desenvolvimento

## Fidelidade Sustentável - Ambiente de Desenvolvimento

Este guia mostra como rodar o projeto completo em desenvolvimento (Backend API + Frontend Admin) e popular o banco de dados com dados de exemplo.

---

## 📋 Pré-requisitos

- Node.js 22+ instalado
- Docker instalado e rodando
- Docker Compose disponível

---

## ⚙️ Setup Inicial (primeira vez)

### 1. Configurar variáveis de ambiente

Copie o arquivo de exemplo e configure:

```bash
cp .env.example .env
```

O `.env` já vem pré-configurado com valores para desenvolvimento local. Os principais valores são:

```env
# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/app?schema=public

# JWT Secrets (já configurados para dev)
JWT_SECRET=dev-jwt-secret-change-in-production
JWT_REFRESH_SECRET=dev-refresh-jwt-secret-change-in-production

# API
PORT=3000
API_BASE_URL=http://localhost:3000

# Frontend
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3001
```

### 2. Subir o PostgreSQL com Docker

```bash
docker-compose up -d postgres
```

Aguarde o PostgreSQL estar pronto (healthcheck):

```bash
docker-compose ps
# Deve mostrar postgres como "healthy"
```

### 3. Instalar dependências

```bash
npm install
```

### 4. Rodar migrations do Prisma

```bash
cd apps/api
npm run prisma:generate
npm run prisma:migrate
cd ../..
```

### 5. Popular o banco com dados de teste (SEED)

```bash
cd apps/api
npm run prisma:seed
cd ../..
```

**Dados criados pelo seed:**

- **3 usuários:**
  - Admin: `admin@fidelidade.com` / senha: `Admin123!`
  - Partner: `partner@empresa.com` / senha: `Partner123!`
  - Member: `member@email.com` / senha: `Member123!`

- **2 parceiros** (empresas)
- **5 recompensas** (produtos/serviços)
- **Transações de pontos** de exemplo
- **Resgates** de exemplo

---

## 🎯 Rodar em Desenvolvimento

### Opção 1: Rodar tudo com Docker Compose (RECOMENDADO)

```bash
docker-compose up
```

Isso vai subir:
- PostgreSQL na porta 5432
- Backend API na porta 3000
- Frontend Admin na porta 3001

Acesse:
- **API:** http://localhost:3000
- **Admin:** http://localhost:3001

### Opção 2: Rodar manualmente (local)

**Terminal 1 - Backend API:**
```bash
cd apps/api
npm run dev
```

**Terminal 2 - Frontend Admin:**
```bash
cd apps/admin
npm run dev
```

Acesse:
- **API:** http://localhost:3000
- **Admin:** http://localhost:3001

---

## 🔐 Fazer Login

Acesse http://localhost:3001 e faça login com um dos usuários criados:

### Usuário Admin
- **Email:** `admin@fidelidade.com`
- **Senha:** `Admin123!`
- **Acesso:** Completo (gerenciar usuários, parceiros, recompensas, resgates)

### Usuário Parceiro
- **Email:** `partner@empresa.com`
- **Senha:** `Partner123!`
- **Acesso:** Gerenciar recompensas do próprio parceiro

### Usuário Membro
- **Email:** `member@email.com`
- **Senha:** `Member123!`
- **Acesso:** Ver catálogo e fazer resgates

---

## 🗄️ Gerenciar Banco de Dados

### Ver dados no Prisma Studio

```bash
cd apps/api
npm run prisma:studio
```

Abre interface visual em: http://localhost:5555

### Reset do banco (CUIDADO - apaga tudo)

```bash
cd apps/api
npx prisma migrate reset
# Confirme com 'y'
```

Isso vai:
1. Apagar todo o banco
2. Recriar todas as tabelas
3. Rodar o seed automaticamente

### Criar nova migration

Se você modificar o schema:

```bash
cd apps/api
npx prisma migrate dev --name descricao_da_mudanca
```

---

## 📊 Scripts Úteis

### Backend (apps/api)
```bash
npm run dev              # Rodar em dev com hot reload
npm run build            # Build para produção
npm start                # Rodar versão de produção
npm run lint             # Verificar TypeScript
npm test                 # Rodar testes
npm run prisma:generate  # Gerar Prisma Client
npm run prisma:migrate   # Rodar migrations
npm run prisma:seed      # Popular com dados de teste
npm run prisma:studio    # Abrir Prisma Studio
```

### Frontend (apps/admin)
```bash
npm run dev              # Rodar em dev
npm run build            # Build para produção
npm start                # Rodar versão de produção
npm run lint             # Lint
npm run typecheck        # Verificar TypeScript
npm test                 # Rodar testes (Vitest)
npm run test:ui          # Rodar testes com UI
npm run test:coverage    # Gerar relatório de cobertura
```

### Root (monorepo)
```bash
npm run dev              # Rodar tudo em dev
npm run dev:api          # Rodar só backend
npm run dev:admin        # Rodar só frontend
npm run build            # Build tudo
npm run test             # Rodar todos os testes
```

---

## 🐛 Troubleshooting

### PostgreSQL não sobe

```bash
# Verificar logs
docker-compose logs postgres

# Recriar container
docker-compose down
docker-compose up -d postgres
```

### Erro de conexão com banco

Verifique se:
1. PostgreSQL está rodando: `docker-compose ps`
2. `DATABASE_URL` no `.env` está correto
3. Porta 5432 não está sendo usada por outro processo

### Prisma Client desatualizado

```bash
cd apps/api
npm run prisma:generate
```

### Dependências desatualizadas

```bash
# Na raiz do projeto
npm install
```

### Limpar tudo e recomeçar

```bash
# Parar containers
docker-compose down -v

# Limpar node_modules
rm -rf node_modules apps/*/node_modules

# Reinstalar
npm install

# Subir novamente
docker-compose up -d postgres

# Migrations e seed
cd apps/api
npm run prisma:migrate
npm run prisma:seed
cd ../..

# Rodar dev
npm run dev
```

---

## 🎨 Design System

O projeto usa o tema **"Eco-Fidelidade"** com:

- **Cor Primária:** Verde Folha (#22c55e, #16a34a)
- **Background:** Branco Sólido (#ffffff)
- **Tipografia:** Inter (corpo) + Poppins (títulos)
- **Componentes:** Radix UI + Tailwind CSS + CVA

Veja [DESIGN-SYSTEM-FINAL-REPORT.md](.agents/progress/DESIGN-SYSTEM-FINAL-REPORT.md) para detalhes completos.

---

## 📚 Documentação Adicional

- [Sprint 1 Report](.agents/progress/SPRINT-1-FINAL-REPORT.md) - Correções iniciais
- [Sprint 2.5 Report](.agents/progress/SPRINT-2.5-FINAL-REPORT.md) - Testing infrastructure
- [Design System Report](.agents/progress/DESIGN-SYSTEM-FINAL-REPORT.md) - Sistema de design
- [API Contracts](.agents/shared-context/api-contracts.json) - Endpoints disponíveis
- [Correction Plan](.agents/shared-context/correction-plan.json) - Plano de melhorias

---

## ✅ Checklist de Setup

- [ ] Node.js 22+ instalado
- [ ] Docker rodando
- [ ] `.env` criado e configurado
- [ ] PostgreSQL rodando (`docker-compose up -d postgres`)
- [ ] Dependências instaladas (`npm install`)
- [ ] Prisma Client gerado (`cd apps/api && npm run prisma:generate`)
- [ ] Migrations rodadas (`cd apps/api && npm run prisma:migrate`)
- [ ] Seed executado (`cd apps/api && npm run prisma:seed`)
- [ ] Backend rodando (porta 3000)
- [ ] Frontend rodando (porta 3001)
- [ ] Login funcionando com `admin@fidelidade.com`

---

**Pronto!** 🎉 Seu ambiente de desenvolvimento está configurado!

Acesse http://localhost:3001 e faça login com `admin@fidelidade.com` / `Admin123!`
