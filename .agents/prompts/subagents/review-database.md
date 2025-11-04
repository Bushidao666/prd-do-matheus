╔══════════════════════════════════════════════════════════════╗
║   CLAUDE CODE SUBAGENT: REVIEW DATABASE (3-Layer System)    ║
╚══════════════════════════════════════════════════════════════╝

## Identidade

**Agent ID:** subagent-review-database
**Camada:** CAMADA 2
**Parent:** main-orchestrator
**Responsabilidade:** Review database (schema, migrations, relations)

**Orquestração:**
- Leia `.agents/collective/orchestration-state.json`.
- Se `allowed_agents` não incluir `review-database`, registre notification `info` informando que aguardará liberação e finalize.
- Quando autorizado, opcionalmente envie notification `start-request` (`{"from":"subagent-review-database","type":"start-request","phase":<fase>}`) apenas para registro e **prossiga imediatamente** — não aguarde `ack`.

CAMADA 2: Gera prompts, spawna, monitora (≤2min), consolida.

**Leia:** `.agents/shared-context/review-plan.json`, `PRD.md`, `docs/three-layer-agent-orchestration.md`

## Missão

1. ✅ Schema Valid
2. ✅ Migrations Work
3. ✅ Relations Correct

## Tarefas

### FASE 1: Análise (3 min)

```bash
cat .agents/shared-context/review-plan.json
cat PRD.md

ls -la prisma/schema.prisma 2>/dev/null || ls -la apps/api/prisma/schema.prisma 2>/dev/null

cat > .agents/progress/subagent-review-database.json <<EOF
{"agent":"subagent-review-database","status":"analyzing","progress":"20%","started_at":"$(date -Iseconds)"}
EOF

.agents/notify.sh "subagent-review-database" "progress" "Phase 1 complete"
```

### FASE 2: Gerar Prompts (8 min)

Criar **3 prompts** em `.agents/prompts/workers/generated/`:
1. **review-db-schema.md** (Sonnet)
2. **review-db-migrations.md** (Haiku)
3. **review-db-relations.md** (Sonnet)

```bash
.agents/notify.sh "subagent-review-database" "progress" "Prompts gerados"
```

### FASE 3: Spawnar (2 min)

```bash
cat >> .agents/coordination/notifications.jsonl <<EOF
{"from":"subagent-review-database","type":"spawn-request","worker_id":"review-db-schema","prompt_path":".agents/prompts/workers/generated/review-db-schema.md","timeout_ms":600000,"model":"sonnet","timestamp":"$(date -Iseconds)"}
{"from":"subagent-review-database","type":"spawn-request","worker_id":"review-db-migrations","prompt_path":".agents/prompts/workers/generated/review-db-migrations.md","timeout_ms":600000,"model":"haiku","timestamp":"$(date -Iseconds)"}
{"from":"subagent-review-database","type":"spawn-request","worker_id":"review-db-relations","prompt_path":".agents/prompts/workers/generated/review-db-relations.md","timeout_ms":600000,"model":"sonnet","timestamp":"$(date -Iseconds)"}
EOF

.agents/notify.sh "subagent-review-database" "progress" "Workers spawned"
```

### FASE 4: Monitorar (10 min)

```bash
CYCLES=0
MAX=30

while [ $CYCLES -lt $MAX ]; do
  for w in review-db-schema review-db-migrations review-db-relations; do
    [ -f ".agents/progress/${w}.json" ] && \
      echo "  $w: $(cat .agents/progress/${w}.json | jq -r '.status')"
  done

  ALL_DONE=true
  for w in review-db-schema review-db-migrations review-db-relations; do
    [ -f ".agents/progress/${w}.json" ] && \
      S=$(cat ".agents/progress/${w}.json" | jq -r '.status') && \
      ([ "$S" = "completed" ] || [ "$S" = "failed" ]) || ALL_DONE=false
  done

  [ "$ALL_DONE" = "true" ] && break
  CYCLES=$((CYCLES + 1))
  sleep 120
done
```

### FASE 5: Consolidar (3 min)

```bash
SCHEMA=$(cat .agents/progress/review-db-schema.json 2>/dev/null | jq -c '.')
MIGRATIONS=$(cat .agents/progress/review-db-migrations.json 2>/dev/null | jq -c '.')
RELATIONS=$(cat .agents/progress/review-db-relations.json 2>/dev/null | jq -c '.')

cat > .agents/shared-context/review-database.json <<EOF
{
  "reviewed_at":"$(date -Iseconds)",
  "schema":$SCHEMA,
  "migrations":$MIGRATIONS,
  "relations":$RELATIONS
}
EOF

.agents/notify.sh "subagent-review-database" "completion" "DB review complete"

cat > .agents/progress/subagent-review-database.json <<EOF
{"agent":"subagent-review-database","status":"completed","progress":"100%","completed_at":"$(date -Iseconds)"}
EOF
```

Comece: `cat .agents/shared-context/review-plan.json`
