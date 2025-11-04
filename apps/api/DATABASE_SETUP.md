# Database Setup Instructions

## Status: Schema e Migration Prontos

O schema Prisma foi implementado completamente conforme especificado em `.agents/shared-context/schemas.json`.

### O que foi implementado:

#### 1. Schema Prisma (`prisma/schema.prisma`)
- **10 tabelas** implementadas:
  - User (participantes, admins, e contatos de parceiros)
  - Partner (empresas parceiras)
  - Reward (catálogo de recompensas)
  - Redemption (registros de resgates)
  - LedgerEntry (movimentações de pontos)
  - ImportBatch (controle de importações)
  - AuditLog (trilha de auditoria)
  - RefreshToken (sessões persistentes)
  - PointRule (@@ignore - Phase 2)
  - Settings (@@ignore - Phase 2)

- **11 ENUMs** definidos:
  - UserRole: ADMIN, MEMBER, PARTNER
  - UserStatus: ACTIVE, INVITED, SUSPENDED, INACTIVE
  - PartnerStatus: ACTIVE, INACTIVE
  - RewardStatus: ACTIVE, INACTIVE, OUT_OF_STOCK, ARCHIVED
  - RedemptionStatus: REQUESTED, APPROVED, REJECTED, CANCELLED, DISPATCHED
  - DispatchChannel: WHATSAPP, EMAIL, TXT, UNSPECIFIED
  - LedgerEntryType: EARN, REDEEM, ADJUSTMENT
  - ImportBatchType: USERS, POINTS
  - ImportBatchStatus: PENDING, PROCESSING, COMPLETED, FAILED
  - AuditActorType: USER, SYSTEM, ADMIN
  - PointRuleStatus: ACTIVE, INACTIVE, ARCHIVED

- **Todos os relacionamentos** configurados:
  - Foreign keys entre todas as tabelas
  - Relacionamentos one-to-many e many-to-one
  - Relações opcionais onde especificado

- **Todos os índices** implementados:
  - Índices únicos (cpf, email, tokenId, tokenHash, externalReference)
  - Índices de busca (status, partnerId, userId, etc.)
  - Índices compostos (userId + createdAt, entityName + entityId)

#### 2. Migration (`prisma/migrations/20251101_init/migration.sql`)
- Migration SQL completa gerada manualmente
- Inclui todas as tabelas, ENUMs, índices e foreign keys
- Pronta para aplicação quando o banco estiver disponível

#### 3. Seed Script (`prisma/seed.ts`)
- Script atualizado com os ENUMs corretos
- Dados de exemplo:
  - 1 Admin (admin@rewards.com / senha123)
  - 1 Partner Admin (admin@acmecorp.com / senha123)
  - 1 Member (member@example.com / senha123)
  - 2 Partners
  - 3 Rewards
  - 3 Ledger Entries (15.000 pontos para member)
  - 1 Redemption (dispatched)
  - 1 Import Batch
  - 3 Audit Logs
  - 1 Refresh Token

---

## Próximos Passos (quando o PostgreSQL estiver disponível):

### 1. Iniciar o PostgreSQL

Opção A - Docker Compose (recomendado):
```bash
# Se Docker estiver configurado corretamente
docker compose up -d postgres

# Aguardar o healthcheck
docker compose logs -f postgres
```

Opção B - PostgreSQL local:
```bash
# Verificar se está rodando
sudo systemctl status postgresql

# Se não estiver, iniciar
sudo systemctl start postgresql
```

### 2. Aplicar a Migration

```bash
cd apps/api

# Aplicar migration
npx prisma migrate deploy

# Ou se quiser criar uma nova migration (modo dev)
npx prisma migrate dev --name init
```

### 3. Gerar Prisma Client

```bash
npx prisma generate
```

### 4. Executar Seed

```bash
npx prisma db seed

# Ou manualmente
npm run prisma:seed
```

### 5. Verificar Database

```bash
# Abrir Prisma Studio para visualizar os dados
npx prisma studio

# Ou conectar via psql
psql postgresql://postgres:postgres@localhost:5432/rewards_dev
```

---

## Troubleshooting

### Erro: "Can't reach database server"
- Verificar se PostgreSQL está rodando: `docker compose ps` ou `sudo systemctl status postgresql`
- Verificar DATABASE_URL no `.env`
- Verificar firewall e portas

### Erro: "Migration failed"
- Resetar banco (CUIDADO - apaga tudo): `npx prisma migrate reset`
- Aplicar novamente: `npx prisma migrate deploy`

### Erro: "Prisma Client not generated"
- Executar: `npx prisma generate`
- Reconstruir projeto: `npm run build`

---

## Validação

Após executar os passos acima, você deve ter:

- ✅ 8 tabelas criadas no banco (PointRule e Settings são ignoradas - Phase 2)
- ✅ Todos os ENUMs configurados
- ✅ Dados de seed inseridos (3 users, 2 partners, 3 rewards, etc.)
- ✅ Prisma Client gerado com tipos TypeScript
- ✅ Banco pronto para desenvolvimento

---

## Notificação ao Backend

Após concluir a configuração do banco, notifique o Backend Agent:

```bash
.agents/notify.sh "Database schemas implementados e migrations aplicadas com sucesso. Banco de dados pronto para desenvolvimento da API."
```

---

**Implementado por:** Database Implementation Agent
**Data:** 2025-11-01
**Baseado em:** `.agents/shared-context/schemas.json`
