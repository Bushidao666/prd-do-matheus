# API App

Fastify + Prisma service for Rewards Platform.

## Database Schema Status

✅ **Schema implementado e pronto para migration**

- 10 tabelas definidas (8 ativas, 2 Phase 2)
- 11 ENUMs configurados
- 11 relacionamentos com foreign keys
- 18 índices (únicos e de busca)
- Migration SQL completa
- Seed script com dados de exemplo

## Quick Start

### 1. Start PostgreSQL

```bash
# From project root
docker compose up -d postgres
```

### 2. Setup Database

```bash
# Automated setup
./setup-database.sh

# Or manual steps
npx prisma migrate deploy
npx prisma generate
npx prisma db seed
```

### 3. Start API

```bash
npm run dev
```

## Documentation

- 📋 [DATABASE_SETUP.md](./DATABASE_SETUP.md) - Complete setup instructions
- 📊 [SCHEMA_IMPLEMENTATION_REPORT.md](./SCHEMA_IMPLEMENTATION_REPORT.md) - Detailed implementation report
- 🗄️ [prisma/schema.prisma](./prisma/schema.prisma) - Database schema

## Test Credentials

After seeding:

- **Admin:** admin@rewards.com / senha123
- **Partner:** admin@acmecorp.com / senha123
- **Member:** member@example.com / senha123 (10,000 points)

## Prisma Commands

```bash
# View database
npx prisma studio

# Generate client
npx prisma generate

# Create migration
npx prisma migrate dev --name description

# Apply migrations
npx prisma migrate deploy

# Reset database (CAUTION: deletes all data)
npx prisma migrate reset
```
