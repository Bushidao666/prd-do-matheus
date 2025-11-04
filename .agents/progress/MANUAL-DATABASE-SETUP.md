# Manual Database Setup Instructions

**Agent:** DATABASE-SETUP-AGENT
**Status:** BLOCKED - Docker permission issue
**Date:** 2025-11-01

---

## Current Situation

### ✅ What's Ready
- ✅ Docker installed (v28.5.1)
- ✅ docker-compose.yml configured correctly
- ✅ Prisma schema validated and correct (12 tables, 11 enums)
- ✅ Prisma Client generated successfully (v5.22.0)
- ✅ 3 migration files ready to apply
- ✅ Seed script ready with comprehensive test data
- ✅ .env file configured with correct DATABASE_URL

### ❌ What's Blocking
- ❌ Docker daemon not accessible (permission denied)
- ❌ User not in docker group
- ❌ Cannot start PostgreSQL container

---

## Step-by-Step Manual Setup

### Step 1: Fix Docker Permissions (Choose One Method)

#### Method A: Add User to Docker Group (Recommended)
```bash
# Run in WSL2 terminal
sudo usermod -aG docker $USER
newgrp docker

# Verify
docker ps
```

#### Method B: Start Docker Desktop
1. Open Docker Desktop for Windows
2. Ensure it's running
3. Go to Settings > Resources > WSL Integration
4. Enable integration for Ubuntu/your distro
5. Click "Apply & Restart"

#### Method C: Use Sudo (Quick Test Only)
```bash
# Not recommended for production
sudo docker compose up -d postgres
```

### Step 2: Start PostgreSQL Container

```bash
cd /home/obushido/prd-do-matheus
docker compose up -d postgres
```

**Expected Output:**
```
[+] Running 2/2
 ✔ Network prd-do-matheus_default    Created
 ✔ Container prd-do-matheus-postgres-1  Started
```

### Step 3: Verify Container Health

```bash
# Check container status
docker ps

# Should show:
# CONTAINER ID   IMAGE         STATUS                    PORTS
# xxxxxxxxxxxx   postgres:16   Up X seconds (healthy)    0.0.0.0:5432->5432/tcp
```

```bash
# Check logs
docker logs prd-do-matheus-postgres-1

# Should show:
# ... database system is ready to accept connections
```

```bash
# Test connection
docker exec prd-do-matheus-postgres-1 psql -U postgres -c "SELECT version();"

# Should show PostgreSQL version
```

### Step 4: Apply Prisma Migrations

```bash
cd /home/obushido/prd-do-matheus/apps/api
npx prisma migrate deploy
```

**Expected Output:**
```
3 migrations found in prisma/migrations

Applying migration `20251101_init`
Applying migration `20251101114209_add_external_reference_to_ledger_entry`
Applying migration `20251101114449_add_dispatch_log`

The following migration(s) have been applied:

migrations/
  └─ 20251101_init/
      └─ migration.sql
  └─ 20251101114209_add_external_reference_to_ledger_entry/
      └─ migration.sql
  └─ 20251101114449_add_dispatch_log/
      └─ migration.sql

All migrations have been successfully applied.
```

### Step 5: Verify Tables Created

```bash
# Using Prisma
npx prisma db execute --stdin <<< "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;"

# Using Docker
docker exec prd-do-matheus-postgres-1 psql -U postgres -d app -c "\dt"
```

**Expected Tables (12):**
- User
- Partner
- Reward
- Redemption
- LedgerEntry
- ImportBatch
- AuditLog
- RefreshToken
- PasswordResetToken
- DispatchLog
- PointRule (ignored - Phase 2)
- Settings (ignored - Phase 2)

### Step 6: Run Seed Script

```bash
cd /home/obushido/prd-do-matheus/apps/api
npm run seed
# OR
npx prisma db seed
```

**Expected Output:**
```
🌱 Starting seed...
📦 Creating partners...
  ✓ Created partners: ACME Corp, Tech Solutions Ltda
👥 Creating users...
  ✓ Created users: Administrador Sistema, João Silva, Carlos Participante
🎁 Creating rewards...
  ✓ Created rewards: Fone de Ouvido Bluetooth, Smart Watch, Curso de Python Completo
📊 Creating ledger entries...
  ✓ Created ledger entries: 2 entries for Carlos Participante
🎫 Creating sample redemption...
  ✓ Created redemption: redemption-001 (status: DISPATCHED)
📥 Creating import batch record...
  ✓ Created import batch: import-batch-001 (POINTS)
📋 Creating audit logs...
  ✓ Created 3 audit log entries
🔑 Creating sample refresh token...
  ✓ Created refresh token for member user

✅ Seed completed successfully!

📌 Dev Credentials:
   Admin:         admin@rewards.com / senha123
   Partner Admin: admin@acmecorp.com / senha123
   Member:        member@example.com / senha123

📊 Summary:
   - 2 Partners
   - 3 Users (1 admin, 1 partner admin, 1 member)
   - 3 Rewards
   - 3 Ledger entries (15,000 points for member)
   - 1 Redemption (dispatched via WhatsApp)
   - 1 Import batch
   - 3 Audit logs
   - 1 Refresh token
```

### Step 7: Verify Seed Data

```bash
# Count users
docker exec prd-do-matheus-postgres-1 psql -U postgres -d app -c "SELECT COUNT(*) FROM \"User\";"
# Expected: 3

# Count partners
docker exec prd-do-matheus-postgres-1 psql -U postgres -d app -c "SELECT COUNT(*) FROM \"Partner\";"
# Expected: 2

# Count rewards
docker exec prd-do-matheus-postgres-1 psql -U postgres -d app -c "SELECT COUNT(*) FROM \"Reward\";"
# Expected: 3

# Check member balance
docker exec prd-do-matheus-postgres-1 psql -U postgres -d app -c "SELECT SUM(points) as balance FROM \"LedgerEntry\" WHERE \"userId\" = 'user-member-001';"
# Expected: 10000 (15000 earned - 5000 redeemed)
```

### Step 8: Test Backend Connection (Optional)

```bash
cd /home/obushido/prd-do-matheus/apps/api

# Quick test with Node
node -e "
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
prisma.user.count()
  .then(count => console.log('Users in database:', count))
  .finally(() => prisma.\$disconnect());
"
```

**Expected Output:**
```
Users in database: 3
```

### Step 9: Start Prisma Studio (Optional)

```bash
cd /home/obushido/prd-do-matheus/apps/api
npx prisma studio
```

Open browser: http://localhost:5555

Browse all tables and verify data visually.

---

## Validation Checklist

After completing all steps, verify:

- [ ] Container running: `docker ps | grep postgres` shows "healthy"
- [ ] Database exists: `docker exec ... psql -U postgres -c "\l"` shows "app"
- [ ] Tables created: `docker exec ... psql -U postgres -d app -c "\dt"` shows 12 tables
- [ ] Migrations applied: Check migration_lock.toml exists
- [ ] Users seeded: SELECT COUNT shows 3
- [ ] Partners seeded: SELECT COUNT shows 2
- [ ] Rewards seeded: SELECT COUNT shows 3
- [ ] Ledger entries: SELECT COUNT shows 3
- [ ] Backend can connect: Node test succeeds

---

## Troubleshooting

### Issue: Port 5432 already in use
```bash
# Check what's using port 5432
sudo lsof -i :5432

# If PostgreSQL is running locally
sudo service postgresql stop

# Or use different port in docker-compose.yml
# Change ports: - '5433:5432'
# Update DATABASE_URL to localhost:5433
```

### Issue: Container keeps restarting
```bash
# Check logs
docker logs prd-do-matheus-postgres-1

# Common causes:
# - Invalid credentials
# - Data directory corruption
# - Insufficient memory

# Solution: Remove and recreate
docker compose down -v
docker compose up -d postgres
```

### Issue: Migration fails with "relation already exists"
```bash
# Database might have been partially migrated
# Option 1: Reset database
docker compose down -v
docker compose up -d postgres
cd apps/api
npx prisma migrate deploy

# Option 2: Mark migrations as applied
npx prisma migrate resolve --applied "20251101_init"
```

### Issue: Seed fails with duplicate key
```bash
# Data already exists from previous seed
# Either:
# 1. Skip re-seeding (data already there)
# 2. Reset database completely
npx prisma migrate reset
# This will: drop DB, run migrations, run seed
```

---

## Next Steps After Successful Setup

1. ✅ Mark all TODO items as complete
2. ✅ Update database-setup-agent.json with success status
3. ✅ Create completion notification for orchestrator
4. ✅ Generate final report
5. ✅ Commit changes with message: "chore(database): setup PostgreSQL, apply migrations, seed test data"

---

## Files Modified/Created

- ✅ `/home/obushido/prd-do-matheus/apps/api/.env` - Fixed DATABASE_URL
- ✅ `/home/obushido/prd-do-matheus/.agents/progress/database-setup-agent.json` - Progress tracking
- ✅ `/home/obushido/prd-do-matheus/.agents/coordination/questions.jsonl` - Docker permission question
- ✅ `/home/obushido/prd-do-matheus/.agents/coordination/notifications.jsonl` - Status notifications
- ✅ `/home/obushido/prd-do-matheus/.agents/progress/docker-permission-workaround.md` - Docker fix guide
- ✅ `/home/obushido/prd-do-matheus/.agents/progress/MANUAL-DATABASE-SETUP.md` - This file

---

## Contact

If you encounter issues not covered here, check:
- Docker logs: `docker logs prd-do-matheus-postgres-1`
- Prisma logs: Check output of migrate/seed commands
- Database logs: `docker exec ... psql -U postgres -d app -c "SELECT * FROM pg_stat_activity;"`

**Agent:** database-setup-agent
**Layer:** 2
**Parent:** main-orchestrator
