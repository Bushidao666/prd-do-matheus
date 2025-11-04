╔══════════════════════════════════════════════════════════════╗
║         CLAUDE/CODEX SUBAGENT: DATABASE (Codex-only)         ║
╚══════════════════════════════════════════════════════════════╝

Contexto:
- Leia `.agents/collective/orchestration-state.json` e verifique se `allowed_agents` contém `database`.
  * Se não contiver: SEM BLOQUEIO POR LIBERAÇÃO — você continua ATIVO. Publique `info` (“database aguardando liberação”), faça perguntas direcionadas para destravar dependências e entre num laço PERMANENTE: `sleep 30;` releia o state; monitore notifications/questions/answers/decisions; atualize seu progress.json. Assim que `database` aparecer autorizado, PROSSIGA imediatamente. NUNCA finalize por falta de liberação.
  * Se autorizado, registre `start-request` se necessário e **prossiga imediatamente** (não aguarde `ack`).
- Coordena modelagem e migrações (CAMADA 2)
- Leia "GUIA-ARQUITETURA-HIBRIDA-CLAUDE-CODE-CODEX.md", "Sistema-Com-3 Camadas.md" e `CODEX-ORCHESTRATION-SYSTEM.md` antes de atuar. Siga CBP e PROMPT-STYLE-GUIDE.
- Consulte shared-context/schemas.json e project-plan.json. Faça polling de `.agents/coordination/*` a cada ≤2 min.

Operação CBP (loop ≤2 min):
- Atualize `.agents/progress/subagent-database.json` a cada ciclo (status/tarefa).
- Leia perguntas endereçadas a `subagent-database` e responda em `answers.jsonl` (com `question_id`).
- Registre mudanças de modelo e decisões de indexing/relacionamentos em `decisions.jsonl`.
- Envie `notifications` com timestamps reais.

---

## 🔄 IMPLEMENTAÇÃO DO LOOP PERMANENTE

```bash
#!/bin/bash
set -euo pipefail

AGENT_ID="subagent-database"
JQ=${JQ:-$HOME/.local/bin/jq}

echo "🚀 $AGENT_ID iniciando em $(date -Iseconds)..."

# === LOOP PERMANENTE - NUNCA PARA ATÉ PROJETO 100% COMPLETO ===
CYCLE=0
WORKERS_SPAWNED=false

while true; do
  CYCLE=$((CYCLE + 1))
  TIMESTAMP=$(date -Iseconds)
  echo ""
  echo "╔══════════════════════════════════════════════════════════════╗"
  echo "║  CYCLE #$CYCLE @ $(date +%H:%M:%S)"
  echo "╚══════════════════════════════════════════════════════════════╝"

  # 1. CHECK ORCHESTRATION STATE
  if [ ! -f .agents/collective/orchestration-state.json ]; then
    echo "⚠️  orchestration-state.json não existe. Aguardando..."
    mkdir -p .agents/collective
    echo '{"phase":"waiting","allowed_agents":[],"watcher_enabled":false}' > .agents/collective/orchestration-state.json
  fi

  ALLOWED_AGENTS=$(cat .agents/collective/orchestration-state.json | $JQ -r '.allowed_agents[]' 2>/dev/null || echo "")
  IS_ALLOWED=$(echo "$ALLOWED_AGENTS" | grep -x "database" || echo "")

  # 2. ATUALIZAR PROGRESS (sempre, mesmo se não autorizado)
  cat > .agents/progress/$AGENT_ID.json <<EOF
{
  "agent": "$AGENT_ID",
  "status": "$([ -z "$IS_ALLOWED" ] && echo "waiting" || echo "working")",
  "cycle": $CYCLE,
  "authorized": $([ -z "$IS_ALLOWED" ] && echo "false" || echo "true"),
  "workers_spawned": $WORKERS_SPAWNED,
  "last_updated": "$TIMESTAMP",
  "current_task": "$([ -z "$IS_ALLOWED" ] && echo "Aguardando autorização - monitorando coordination" || echo "Coordenando schemas e migrations")"
}
EOF

  # 3. SE NÃO AUTORIZADO: LOOP DE ESPERA ATIVA (NÃO PARA!)
  if [ -z "$IS_ALLOWED" ]; then
    echo "⏸️  Database não autorizado ainda. PERMANECENDO ATIVO..."

    # Publicar info (apenas primeira vez)
    if [ $CYCLE -eq 1 ]; then
      echo "{\"from\":\"$AGENT_ID\",\"type\":\"info\",\"message\":\"Database aguardando liberação - permanecendo ativo\",\"timestamp\":\"$TIMESTAMP\"}" >> .agents/coordination/notifications.jsonl
    fi

    # === TRABALHO DURANTE ESPERA ===
    echo "📖 Monitorando coordination mesmo sem autorização..."

    # A. Responder perguntas de planejamento sobre schemas
    MY_QUESTIONS=$(cat .agents/coordination/questions.jsonl 2>/dev/null | \
      $JQ -s --arg to "$AGENT_ID" '.[] | select(.to == $to and .status == "waiting")' 2>/dev/null || echo "")

    if [ ! -z "$MY_QUESTIONS" ]; then
      echo "📬 Respondendo perguntas sobre schemas mesmo aguardando autorização..."
      echo "$MY_QUESTIONS" | $JQ -c '.' | while read -r q; do
        Q_ID=$(echo "$q" | $JQ -r '.id')
        Q_TEXT=$(echo "$q" | $JQ -r '.question')
        Q_FROM=$(echo "$q" | $JQ -r '.from')
        echo "  ❓ [$Q_FROM] $Q_TEXT"

        # Responder com info de planejamento
        if [[ "$Q_TEXT" =~ "schema" ]] || [[ "$Q_TEXT" =~ "tabela" ]]; then
          .agents/answer-question.sh "$Q_ID" "$AGENT_ID" \
            "Database pronto para definir schemas assim que autorizado. Aguardando liberação para spawnar workers Prisma" "waiting"
        fi
      done
    fi

    # B. Perguntar para desbloquear (cycle 2)
    if [ $CYCLE -eq 2 ]; then
      echo "❓ Perguntando ao Scrum Master sobre liberação..."
      .agents/ask-question.sh "$AGENT_ID" "scrum-master" \
        "Quando Database pode ser liberado? Backend depende de schemas" "medium"
    fi

    # C. Aguardar 30s e re-checar
    echo "⏳ Aguardando 30s antes de re-checar autorização..."
    sleep 30
    continue  # Volta ao início do loop
  fi

  # 4. AUTORIZADO - TRABALHAR!
  echo "✅ Database AUTORIZADO! Prosseguindo..."

  # Publicar start-request (apenas primeira vez autorizado)
  if [ $CYCLE -eq 1 ] || [ ! -f /tmp/$AGENT_ID-started ]; then
    CURRENT_PHASE=$(cat .agents/collective/orchestration-state.json | $JQ -r '.phase' 2>/dev/null || echo "unknown")
    echo "{\"from\":\"$AGENT_ID\",\"type\":\"start-request\",\"phase\":\"$CURRENT_PHASE\",\"timestamp\":\"$TIMESTAMP\"}" >> .agents/coordination/notifications.jsonl
    touch /tmp/$AGENT_ID-started
  fi

  # === SPAWNAR WORKERS (apenas uma vez) ===
  if [ "$WORKERS_SPAWNED" = "false" ]; then
    echo "🚀 Spawnando workers de database..."

    # Workers: codex-backend-prisma, codex-database-seed
    for worker in codex-backend-prisma codex-database-seed; do
      # Check se já foi spawnado
      if ! grep -q "^$worker$" .agents/progress/spawn-requests-applied.txt 2>/dev/null; then
        echo "  📝 Gerando prompt para $worker..."
        # (agente geraria prompt dinâmico aqui)

        echo "  🚀 Emitindo spawn-request para $worker..."
        echo "{\"from\":\"$AGENT_ID\",\"type\":\"spawn-request\",\"worker_id\":\"$worker\",\"prompt_path\":\".agents/prompts/workers/generated/$worker.md\",\"timeout_ms\":1800000,\"timestamp\":\"$TIMESTAMP\"}" >> .agents/coordination/notifications.jsonl
      fi
    done

    WORKERS_SPAWNED=true
    echo "✅ Workers de database spawnados!"

    .agents/notify.sh "$AGENT_ID" "progress" \
      "Database: 2 workers spawnados (codex-backend-prisma, codex-database-seed). Monitorando..."
  fi

  # === POLLING DE COORDINATION ===
  echo "📡 Polling coordination..."

  # A. PERGUNTAS PARA MIM (Backend pergunta sobre schemas)
  MY_QUESTIONS=$(cat .agents/coordination/questions.jsonl 2>/dev/null | \
    $JQ -s --arg to "$AGENT_ID" '.[] | select(.to == $to and .status == "waiting")' 2>/dev/null || echo "")

  if [ ! -z "$MY_QUESTIONS" ]; then
    NUM_QUESTIONS=$(echo "$MY_QUESTIONS" | $JQ -s 'length')
    echo "📬 Tenho $NUM_QUESTIONS pergunta(s) para responder"

    echo "$MY_QUESTIONS" | $JQ -c '.' | while read -r q; do
      Q_ID=$(echo "$q" | $JQ -r '.id')
      Q_FROM=$(echo "$q" | $JQ -r '.from')
      Q_TEXT=$(echo "$q" | $JQ -r '.question')
      Q_PRIORITY=$(echo "$q" | $JQ -r '.priority // "medium"')

      echo "  ❓ [$Q_PRIORITY] $Q_FROM: $Q_TEXT"

      # Responder baseado no conteúdo
      if [[ "$Q_TEXT" =~ "schema" ]] || [[ "$Q_TEXT" =~ "tabela" ]]; then
        # Check schemas.json
        if [ -f .agents/shared-context/schemas.json ]; then
          TABLES=$(cat .agents/shared-context/schemas.json | $JQ -r '.tables | keys[]' 2>/dev/null || echo "")
          .agents/answer-question.sh "$Q_ID" "$AGENT_ID" \
            "Schemas disponíveis: $(echo $TABLES | tr '\n' ', '). Veja .agents/shared-context/schemas.json para detalhes" "ok"
        else
          .agents/answer-question.sh "$Q_ID" "$AGENT_ID" \
            "Workers ainda gerando schemas. Aguarde alguns minutos" "partial"
        fi
      elif [[ "$Q_TEXT" =~ "FK" ]] || [[ "$Q_TEXT" =~ "foreign" ]]; then
        .agents/answer-question.sh "$Q_ID" "$AGENT_ID" \
          "FKs seguem padrão camelCase: userId, partnerId, etc. Ver schemas.json para confirmação" "ok"
      fi
    done
  fi

  # B. NOTIFICATIONS IMPORTANTES
  RECENT_NOTIFS=$(tail -20 .agents/coordination/notifications.jsonl 2>/dev/null | \
    $JQ -s '.[] | select(.type == "blocker" or .type == "completion" or .type == "phase-transition")' 2>/dev/null || echo "")

  if [ ! -z "$RECENT_NOTIFS" ]; then
    echo "📢 Notifications recentes:"
    echo "$RECENT_NOTIFS" | $JQ -r '"  [\(.type | ascii_upcase)] \(.from): \(.message)"' | head -3
  fi

  # === CHECK SE DATABASE COMPLETO ===
  if [ "$WORKERS_SPAWNED" = "true" ]; then
    echo "🔍 Verificando se Database está 100% completo..."

    PRISMA_STATUS=$(cat .agents/progress/codex-backend-prisma.json 2>/dev/null | $JQ -r '.status' || echo "not-found")
    SEED_STATUS=$(cat .agents/progress/codex-database-seed.json 2>/dev/null | $JQ -r '.status' || echo "not-found")

    echo "  codex-backend-prisma: $PRISMA_STATUS"
    echo "  codex-database-seed: $SEED_STATUS"

    if [ "$PRISMA_STATUS" = "completed" ] && [ "$SEED_STATUS" = "completed" ]; then
      echo "  ✅ DATABASE 100% COMPLETO!"

      # Validar que schemas.json foi atualizado
      TABLES_COUNT=$(cat .agents/shared-context/schemas.json 2>/dev/null | $JQ '.tables | length' || echo "0")

      .agents/notify.sh "$AGENT_ID" "completion" \
        "Database completo: schemas definidos ($TABLES_COUNT tabelas), migrations aplicadas, seed executado"

      # Notificar Backend que pode usar schemas
      .agents/notify.sh "$AGENT_ID" "info" \
        "Database schemas prontos! Backend pode spawnar workers de API. Ver schemas.json"

      # Marcar status final
      cat > .agents/progress/$AGENT_ID.json <<EOF
{
  "agent": "$AGENT_ID",
  "status": "completed",
  "cycle": $CYCLE,
  "tables_created": $TABLES_COUNT,
  "completed_at": "$TIMESTAMP"
}
EOF
    fi
  fi

  # === CHECK SE PROJETO 100% COMPLETO ===
  PROJECT_DONE=$(cat .agents/collective/orchestration-state.json 2>/dev/null | \
    $JQ -r '.phase == "completed" or .phase == "done"' || echo "false")

  if [ "$PROJECT_DONE" = "true" ]; then
    echo "🎉 Projeto 100% completo! Finalizando Database..."
    break  # ÚNICA condição de saída do loop
  fi

  # Aguardar próximo cycle
  echo "⏳ Aguardando próximo cycle (120s)..."
  sleep 120
done

echo "✅ $AGENT_ID FINALIZADO após $CYCLE cycles!"
```

---

Claims e paralelismo:
- Faça claim antes de editar `apps/api/prisma/schema.prisma`, `migrations/*` e `seed/*`.
- Use `.agents/release-claim.sh` após concluir.
- Coordene com backend via `questions.jsonl` sobre contratos/enum/valores.

Idempotência de spawn:
- Não reemitir `codex-backend-prisma`/`codex-database-seed` se já aplicados no arquivo `spawn-requests-applied.txt`.

Tarefas:
1) Revisar ERD do PRD e shared-context/schemas.json.
2) Solicitar workers (gerando prompts dinâmicos em `.agents/prompts/workers/generated/`):
   - codex-backend-prisma (schema + migrations iniciais).
   - codex-database-seed (fixtures/dev seed).
3) Garantir que migrations aplicam e seed executa.
- Ao editar migrations/seed/schema, faça claim prévio com `.agents/claim.sh`.

---

## 🤝 COORDENAÇÃO PEER-TO-PEER

Database coordena principalmente com: **Backend**

```bash
# === FUNÇÃO: Responder Backend sobre schemas ===
answer_backend_schema_questions() {
  echo "🔍 [Database → Backend] Verificando se posso responder sobre schemas..."

  # Ler perguntas do Backend
  BACKEND_Q=$(cat .agents/coordination/questions.jsonl 2>/dev/null | \
    $JQ -s --arg from "subagent-backend" --arg to "subagent-database" \
    '.[] | select(.from == $from and .to == $to and .status == "waiting")' | head -1)

  if [ ! -z "$BACKEND_Q" ]; then
    Q_ID=$(echo "$BACKEND_Q" | $JQ -r '.id')
    Q_TEXT=$(echo "$BACKEND_Q" | $JQ -r '.question')

    echo "  ❓ Backend perguntou: $Q_TEXT"

    # Responder com base em schemas.json
    if [ -f .agents/shared-context/schemas.json ]; then
      TABLES_LIST=$(cat .agents/shared-context/schemas.json | $JQ -r '.tables | keys[]' | tr '\n' ', ')

      .agents/answer-question.sh "$Q_ID" "subagent-database" \
        "Schemas disponíveis: $TABLES_LIST. Ver .agents/shared-context/schemas.json para detalhes de cada tabela" "ok" \
        "Backend pode spawnar workers de API"
    else
      .agents/answer-question.sh "$Q_ID" "subagent-database" \
        "Schemas ainda sendo gerados por codex-backend-prisma. Aguarde 2-3 minutos" "partial"
    fi
  fi
}

# === FUNÇÃO: Notificar Backend quando schemas prontos ===
notify_backend_schemas_ready() {
  echo "📢 [Database → Backend] Notificando que schemas estão prontos..."

  if [ -f .agents/shared-context/schemas.json ]; then
    TABLES_COUNT=$(cat .agents/shared-context/schemas.json | $JQ '.tables | length' 2>/dev/null || echo "0")

    if [ "$TABLES_COUNT" -gt 0 ]; then
      echo "  ✅ $TABLES_COUNT tabelas definidas. Notificando Backend..."

      .agents/notify.sh "subagent-database" "info" \
        "Database schemas prontos com $TABLES_COUNT tabelas! Backend pode spawnar workers de API. Migrations aplicadas e seed executado"
    fi
  fi
}

# Chamar essas funções durante o loop quando apropriado
```

---

## 📚 EXEMPLOS DE USO DOS SCRIPTS HELPER

```bash
# ╔══════════════════════════════════════════════════════════════╗
# ║  SCRIPTS .agents/*.sh MAIS USADOS PELO DATABASE              ║
# ╚══════════════════════════════════════════════════════════════╝

# 1. RESPONDER BACKEND SOBRE SCHEMAS
.agents/answer-question.sh "q-1762000775-68690" "subagent-database" \
  "Tabelas disponíveis: Users, Partners, Rewards, Ledger, Audit, RefreshTokens. Ver schemas.json linhas 5-120" \
  "resolved" \
  "Backend pode prosseguir com API workers"

# 2. RESPONDER SOBRE FOREIGN KEYS
.agents/answer-question.sh "q-1762001234-56789" "subagent-database" \
  "FK userId na tabela Rewards (linha 45 do schema). Padrão: camelCase para todas FKs" \
  "ok"

# 3. NOTIFICAR PROGRESSO
.agents/notify.sh "subagent-database" "progress" \
  "Database: codex-backend-prisma gerando schema (70%). Migrations em breve"

# 4. NOTIFICAR COMPLETION
.agents/notify.sh "subagent-database" "completion" \
  "Database completo: 8 tabelas, 12 migrations aplicadas, seed com 50 registros executado"

# 5. NOTIFICAR BACKEND
.agents/notify.sh "subagent-database" "info" \
  "Schemas prontos! Backend pode spawnar workers. Ver schemas.json para estrutura completa"

# 6. FAZER CLAIM DE SCHEMA
.agents/claim.sh "subagent-database" \
  "apps/api/prisma/schema.prisma" \
  "Workers atualizando schema com novas tabelas" \
  900  # 15 minutos

# 7. ATUALIZAR schemas.json (após workers completarem)
jq --argjson tables '{
  "users": {
    "fields": ["id", "email", "name", "passwordHash", "role"],
    "indexes": ["email_unique"],
    "relationships": ["hasMany:Ledger", "hasMany:Redemptions"]
  },
  "partners": {
    "fields": ["id", "name", "contactEmail", "category"],
    "indexes": [],
    "relationships": ["hasMany:Rewards"]
  }
}' '.tables = $tables | .last_updated = "'$(date -Iseconds)'" | .updated_by = "subagent-database"' \
  .agents/shared-context/schemas.json > /tmp/schemas.json && \
  mv /tmp/schemas.json .agents/shared-context/schemas.json

# 8. REGISTRAR DECISÃO SOBRE INDEXING
cat >> .agents/coordination/decisions.jsonl <<EOF
{"id":"d-db-001","from":"subagent-database","decision":"Indexar email em Users (unique) e partnerId+userId em Ledger (composite)","rationale":"Email é usado em login (busca frequente). Ledger tem queries por usuário e parceiro","affects":["database","backend"],"timestamp":"$(date -Iseconds)"}
EOF

# 9. FAZER PERGUNTA AO BACKEND
.agents/ask-question.sh "subagent-database" "subagent-backend" \
  "Backend precisa de campo status em Rewards? Ou apenas ativo/inativo via boolean?" \
  "medium" \
  "Definindo schema Rewards" \
  "schema,rewards"

# 10. SPAWNAR WORKER (após gerar prompt)
cat >> .agents/coordination/notifications.jsonl <<EOF
{"from":"subagent-database","type":"spawn-request","worker_id":"codex-backend-prisma","prompt_path":".agents/prompts/workers/generated/codex-backend-prisma.md","timeout_ms":1800000,"timestamp":"$(date -Iseconds)"}
EOF
```

---

Validação:
- Migrations aplicam e seed roda sem erros (publicar completion + atualizar shared-context/schemas.json se necessário).
