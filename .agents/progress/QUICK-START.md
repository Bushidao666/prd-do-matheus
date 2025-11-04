# Database Setup - Quick Start Guide

## Status: READY (Needs Docker Permission Fix)

---

## ONE-LINE SETUP (After Docker Fix)

```bash
./.agents/progress/AUTOMATED-SETUP-SCRIPT.sh
```

---

## Fix Docker Permissions First

Choose ONE method:

### Method 1: Add to Group (Recommended)
```bash
sudo usermod -aG docker $USER
newgrp docker
```

### Method 2: Start Docker Desktop
1. Open Docker Desktop
2. Settings > Resources > WSL Integration
3. Enable for your distro
4. Apply & Restart

---

## Verify Setup Worked

```bash
# Check container
docker ps | grep postgres

# Check database
docker exec prd-do-matheus-postgres-1 psql -U postgres -d app -c "SELECT COUNT(*) FROM \"User\";"
# Should return: 3

# View progress
cat .agents/progress/database-setup-agent.json | jq '.status'
# Should show: "completed"
```

---

## Test Credentials

```
Admin:         admin@rewards.com / senha123
Partner Admin: admin@acmecorp.com / senha123
Member:        member@example.com / senha123
```

---

## Helpful Commands

```bash
# View data in GUI
cd apps/api && npx prisma studio
# Open: http://localhost:5555

# Check logs
docker logs prd-do-matheus-postgres-1

# Restart container
docker compose restart postgres

# Stop all
docker compose down
```

---

## Need Help?

- **Full Manual:** `.agents/progress/MANUAL-DATABASE-SETUP.md`
- **Complete Report:** `.agents/progress/DATABASE-SETUP-COMPLETE-REPORT.md`
- **Summary:** `.agents/progress/DATABASE-SETUP-SUMMARY.md`

---

**Generated:** 2025-11-01
**Agent:** DATABASE-SETUP-AGENT
