# 🎯 Sistema de Orquestração Multi-Agente via Arquivos (Codex-Only)

**Versão:** 2.0 (Adaptação Codex-Only)
**Data:** 2025-11-01
**Autor:** Matheus (GMClinicas)
**Ambiente:** Codex CLI exclusivo (sem Claude Code)

---

## 📋 Índice

1. [Visão Geral](#visão-geral)
2. [Arquitetura Conceitual](#arquitetura-conceitual)
3. [Estrutura de Arquivos](#estrutura-de-arquivos)
4. [Protocolo de Comunicação](#protocolo-de-comunicação)
5. [Camadas do Sistema](#camadas-do-sistema)
6. [Scripts de Coordenação](#scripts-de-coordenação)
7. [Fluxo de Execução](#fluxo-de-execução)
8. [Exemplos Práticos](#exemplos-práticos)
9. [Padrões e Convenções](#padrões-e-convenções)
10. [Troubleshooting](#troubleshooting)
11. [Evoluções Futuras](#evoluções-futuras)

---

## 🎯 Visão Geral

### O Problema

Como fazer múltiplos agentes LLM (Codex CLI) trabalharem coordenadamente em um projeto complexo, sem conflitos, com comunicação eficiente e rastreamento de progresso?

### A Solução

Um **sistema de orquestração baseado em filesystem** que usa:
- **Arquivos JSONL append-only** para comunicação assíncrona
- **JSON compartilhado** para estado e contexto
- **Scripts bash** para operações coordenadas
- **Spawning de processos background** via `codex --yolo exec`

### Filosofia

```
"Filesystem como Message Broker"
```

Ao invés de usar Redis, RabbitMQ ou NATS, usamos:
- `.agents/coordination/*.jsonl` → Message queues
- `.agents/shared-context/*.json` → Shared state database
- `.agents/progress/*.json` → Process registry
- `.agents/logs/*.log` → Observability

**Vantagens:**
- ✅ Zero dependencies (apenas bash + jq)
- ✅ Auditável (append-only logs)
- ✅ Debugável (arquivos legíveis)
- ✅ Portável (funciona em qualquer Unix)
- ✅ Resiliente (filesystem é durável)

---

## 🏗️ Arquitetura Conceitual

### Adaptação do Sistema Original

O sistema original era:
```
Claude Code Main → Claude Subagents → Codex Workers
```

**Adaptação Codex-Only:**
```
Orchestrator (Codex manual/script) → Subagents (Codex) → Workers (Codex)
     ↓                                      ↓                    ↓
  Decisões estratégicas          Coordenação de área      Implementação técnica
  Monitoramento global           Spawn de workers         Polling de comunicação
```

### Fluxo Geral

```
┌──────────────────────────────────────────────────────────────┐
│  1. INICIALIZAÇÃO                                            │
│     - Setup de .agents/ structure                            │
│     - Criação de helper scripts                              │
│     - Inicialização de shared-context                        │
└──────────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────────┐
│  2. SPAWNING DE SUBAGENTS                                    │
│     - scripts/spawn-subagent.sh backend                      │
│     - scripts/spawn-subagent.sh frontend                     │
│     - scripts/spawn-subagent.sh database                     │
│     - ... (paralelo)                                         │
└──────────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────────┐
│  3. SUBAGENTS SPAWNAM WORKERS                                │
│     - Subagent lê seu prompt em prompts/subagents/          │
│     - Gera prompts dinâmicos em prompts/workers/generated/  │
│     - Emite spawn-requests em notifications.jsonl           │
│     - process-spawn-requests.sh detecta e spawna workers    │
└──────────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────────┐
│  4. WORKERS EXECUTAM TAREFAS                                 │
│     - Polling de .agents/coordination/* (≤2min)              │
│     - Leitura de shared-context antes de decisões            │
│     - Implementação de código/testes/docs                    │
│     - Atualização de shared-context ao criar artefatos       │
│     - Notificações de progress/blockers/completion           │
└──────────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────────┐
│  5. COORDENAÇÃO E MONITORAMENTO                              │
│     - Subagents monitoram seus workers                       │
│     - Dashboard CLI (monitor-dashboard.sh)                   │
│     - Resolução de blockers via Q&A                          │
│     - Validação de outputs                                   │
└──────────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────────┐
│  6. FINALIZAÇÃO                                              │
│     - Todos workers completam                                │
│     - Subagents validam entregas                             │
│     - Shared-context consolidado                             │
│     - Projeto pronto                                         │
└──────────────────────────────────────────────────────────────┘
```

---

## 📁 Estrutura de Arquivos

### Árvore Completa

```
projeto/
├── .agents/                          # Sistema de coordenação
│   ├── coordination/                 # Hub de comunicação
│   │   ├── questions.jsonl          # Perguntas entre agentes (append-only)
│   │   ├── answers.jsonl            # Respostas (append-only)
│   │   ├── notifications.jsonl      # Eventos: progress/blocker/completion (append-only)
│   │   ├── decisions.jsonl          # Decisões arquiteturais (append-only)
│   │   └── claims.jsonl             # Lock distribuído para recursos (append-only)
│   │
│   ├── shared-context/              # Estado compartilhado (source of truth)
│   │   ├── project-plan.json        # Plano de fases do projeto
│   │   ├── tech-decisions.json      # Stack técnico e decisões
│   │   ├── business-rules.json      # Regras de negócio críticas
│   │   ├── api-contracts.json       # Contratos de API (endpoints)
│   │   ├── schemas.json             # Schemas de banco de dados
│   │   ├── components.json          # Componentes frontend criados
│   │   └── integration-map.json     # Mapa de integrações
│   │
│   ├── progress/                    # Estado de execução dos agentes
│   │   ├── main-orchestrator.json   # Status do orquestrador
│   │   ├── subagent-backend.json    # Status do subagent backend
│   │   ├── subagent-backend.pid     # PID do processo
│   │   ├── codex-backend-api.json   # Status do worker API
│   │   ├── codex-backend-api.pid    # PID do worker
│   │   ├── applied-patches.txt      # Patches aplicados (deduplicação)
│   │   └── spawn-requests-applied.txt  # Spawn requests processados
│   │
│   ├── logs/                        # Logs detalhados de execução
│   │   ├── subagent-backend.log     # Log do subagent
│   │   ├── codex-backend-api.log    # Log do worker
│   │   └── ...
│   │
│   ├── collective/                  # Padrões e guias
│   │   ├── PROMPT-STYLE-GUIDE.md    # Como escrever prompts
│   │   └── COLLECTIVE-BRAIN-PROTOCOL.md  # Protocolo de comunicação
│   │
│   ├── tmp/                         # Arquivos temporários
│   │   └── prompts/                 # Prompts inline gerados dinamicamente
│   │
│   ├── notify.sh                    # Enviar notificação
│   ├── claim.sh                     # Reivindicar recurso (lock)
│   ├── release-claim.sh             # Liberar recurso
│   ├── renew-claim.sh               # Renovar claim (TTL)
│   ├── ask-question.sh              # Fazer pergunta
│   ├── answer-question.sh           # Responder pergunta
│   └── sync-loop.sh                 # Loop de sincronização (heartbeat)
│
├── scripts/                         # Scripts de operação
│   ├── spawn-codex.sh               # Spawnar processo Codex genérico
│   ├── spawn-subagent.sh            # Spawnar subagent específico
│   ├── spawn-worker.sh              # Spawnar worker específico
│   ├── process-spawn-requests.sh    # Processar spawn-requests do JSONL
│   ├── monitor-dashboard.sh         # Dashboard CLI em tempo real
│   ├── view-context.sh              # Visualizar shared-context
│   ├── view-claims.sh               # Visualizar claims ativos
│   └── apply-patches-from-log.sh    # Aplicar patches dos logs
│
├── prompts/                         # Prompts dos agentes
│   ├── subagents/                   # Prompts dos subagents (estáticos)
│   │   ├── backend.md
│   │   ├── frontend.md
│   │   ├── database.md
│   │   ├── integrations.md
│   │   ├── qa-docs.md
│   │   ├── foundation.md
│   │   ├── review-backend.md
│   │   ├── review-frontend.md
│   │   └── review-qa.md
│   │
│   ├── workers/                     # Prompts dos workers
│   │   ├── codex-backend-api-base.md      # Estáticos (templates)
│   │   ├── codex-backend-auth.md
│   │   ├── codex-backend-crud.md
│   │   └── ...
│   │   └── generated/               # Gerados dinamicamente por subagents
│   │       ├── codex-backend-api-base.md
│   │       └── ...
│   │
│   └── templates/                   # Templates reutilizáveis
│       └── worker-template.md       # Template base para workers
│
└── (seu código do projeto)
```

---

## 📡 Protocolo de Comunicação

### Tipos de Arquivos

#### 1. **JSONL (Append-Only Logs)**

**Características:**
- **Append-only**: Nunca sobrescrever, sempre `>>`
- **Event sourcing**: Histórico completo de eventos
- **Grep-friendly**: Filtrar com `grep | jq`

**Arquivos:**

##### `questions.jsonl` - Sistema de Q&A

```jsonl
{
  "id": "q-1730000000-12345",
  "from": "codex-backend-api",
  "to": "subagent-backend",
  "question": "Qual bcrypt cost factor usar para password hashing?",
  "priority": "high",
  "context": "Implementando /api/auth/register",
  "timestamp": "2025-11-01T10:30:00Z",
  "status": "waiting"
}
```

**Campos:**
- `id`: Gerado por `ask-question.sh` (timestamp + PID)
- `from`: Quem pergunta
- `to`: Destinatário
- `question`: Texto da pergunta
- `priority`: `low|medium|high`
- `context`: Contexto adicional (opcional)
- `timestamp`: ISO 8601
- `status`: `waiting|answered`

##### `answers.jsonl` - Respostas

```jsonl
{
  "id": "ar-1730000120-12346",
  "question_id": "q-1730000000-12345",
  "from": "subagent-backend",
  "answer": "Use bcrypt cost factor 12. É o padrão atual para 2025 (balance entre security e performance).",
  "resolution": "resolved",
  "next_steps": "Proceder com implementação usando bcrypt.hash(password, 12)",
  "timestamp": "2025-11-01T10:32:00Z"
}
```

##### `notifications.jsonl` - Stream de Eventos

```jsonl
{"from":"codex-backend-api","type":"progress","message":"Endpoint POST /api/auth/login 60% completo","timestamp":"2025-11-01T10:35:00Z"}
{"from":"codex-backend-api","type":"completion","message":"Endpoint POST /api/auth/login implementado e testado","details":"3 testes passando, documentado em api-contracts.json","timestamp":"2025-11-01T10:40:00Z"}
{"from":"subagent-backend","type":"blocker","message":"Aguardando decisão sobre rate limiting strategy","blocking":["codex-backend-api","codex-backend-middleware"],"timestamp":"2025-11-01T10:36:00Z"}
{"from":"subagent-backend","type":"spawn-request","worker_id":"codex-backend-audit","prompt_path":"prompts/workers/codex-backend-audit.md","timeout_ms":1800000,"timestamp":"2025-11-01T10:45:00Z"}
```

**Tipos de notificação:**
- `progress`: Atualização de progresso
- `completion`: Tarefa concluída
- `blocker`: Bloqueio aguardando resolução
- `error`: Erro crítico
- `info`: Informação geral
- `status-update`: Mudança de status
- `spawn-request`: Solicitação para spawnar worker
- `decision`: Decisão arquitetural tomada

##### `decisions.jsonl` - Decisões Arquiteturais

```jsonl
{
  "id": "d-001",
  "from": "main-orchestrator",
  "decision": "Use JWT with refresh tokens",
  "rationale": "Melhor UX (não precisa re-login frequente) + segurança (refresh token rotation)",
  "affects": ["backend", "frontend", "database"],
  "alternatives_considered": ["session-based", "JWT-only"],
  "timestamp": "2025-11-01T10:40:00Z"
}
```

##### `claims.jsonl` - Lock Distribuído

```jsonl
{
  "claim_id": "c-1730000200-12347",
  "event_id": "ce-1730000200-12348",
  "action": "claim",
  "status": "active",
  "from": "codex-backend-api",
  "resource": "apps/api/src/routes/auth.ts",
  "reason": "Implementando endpoints de autenticação",
  "started_at": "2025-11-01T10:50:00Z",
  "expires_at": "2025-11-01T11:20:00Z",
  "ttl_sec": 1800
}
```

**Actions:**
- `claim`: Reivindicar recurso
- `renew`: Renovar TTL
- `release`: Liberar recurso

---

#### 2. **JSON (Shared State)**

**Características:**
- **Overwrite**: Pode ser sobrescrito (usar `jq` para updates atômicos)
- **Source of truth**: Estado atual do sistema
- **Validação**: Sempre validar antes de assumir valores

##### `project-plan.json` - Plano de Fases

```json
{
  "version": "2025-11-01",
  "phases": [
    {
      "id": "phase-0",
      "name": "Preparacao e Orquestracao",
      "goal": "Configurar monorepo, variaveis, shared-context e scripts de spawn.",
      "tasks": [
        "Inicializar monorepo e arquivos raiz",
        "Definir .env.example",
        "Garantir diretoria .agents e scripts de comunicacao",
        "Registrar decisoes iniciais e contratos base",
        "Preparar prompts de subagents/workers"
      ]
    },
    {
      "id": "phase-1",
      "name": "Backend e Banco",
      "goal": "Implementar API Fastify com Prisma, auth JWT, CRUDs iniciais.",
      "tasks": [...]
    }
  ]
}
```

##### `tech-decisions.json` - Stack Técnico

```json
{
  "decisions": [
    {
      "id": "td-001",
      "decision": "Stack inicial",
      "backend": "Node.js 22 + Fastify + TypeScript",
      "frontend": "Next.js + TypeScript + Tailwind",
      "database": "PostgreSQL + Prisma",
      "auth": "JWT access 15m + refresh 7d (rotation)",
      "tests": "Vitest + Supertest",
      "infra": "Docker Compose dev + GitHub Actions CI",
      "timestamp": "2025-11-01T05:00:00Z"
    }
  ],
  "last_updated": "2025-11-01T08:10:19Z"
}
```

##### `business-rules.json` - Regras de Negócio

```json
{
  "rules": [
    {
      "id": "BR-AUDIT-001",
      "title": "Auditoria de operacoes criticas",
      "description": "Toda operacao de criacao, atualizacao, exclusao, lancamento de ledger, redencao e importacao deve registrar entrada na tabela AuditLog com ator, entidade, acao e mudancas relevantes.",
      "status": "active",
      "owner": "codex-backend-audit",
      "last_reviewed": "2025-11-01"
    },
    {
      "id": "BR-SEC-004",
      "title": "Mascaramento de PII em logs",
      "description": "Logs de aplicacao e auditoria nao podem armazenar valores sensiveis (senha, tokens, hash, CPF, email, telefone); os campos devem ser mascarados automaticamente antes de persistir ou imprimir.",
      "status": "active",
      "owner": "codex-backend-audit",
      "last_reviewed": "2025-11-01"
    }
  ],
  "last_updated": "2025-11-02T10:00:00Z"
}
```

##### `api-contracts.json` - Contratos de API

```json
{
  "endpoints": [
    {
      "id": "auth-login",
      "path": "/api/auth/login",
      "method": "POST",
      "request": {
        "email": "string (email format)",
        "password": "string (min 8 chars)"
      },
      "response": {
        "success": {
          "access_token": "string (JWT)",
          "refresh_token": "string (JWT)",
          "user": {
            "id": "number",
            "email": "string",
            "name": "string",
            "role": "string (enum: user|admin|partner)"
          }
        },
        "error": {
          "code": "string",
          "message": "string"
        }
      },
      "status": "completed",
      "implemented_by": "codex-backend-api",
      "tests": ["tests/api/auth/login.test.ts"],
      "created_at": "2025-11-01T10:45:00Z"
    }
  ],
  "last_updated": "2025-11-01T10:45:00Z",
  "updated_by": "codex-backend-api"
}
```

##### `progress/*.json` - Status dos Agentes

```json
{
  "agent": "codex-backend-api",
  "status": "working",
  "current_task": "Implementing /login endpoint",
  "progress": "60%",
  "started_at": "2025-11-01T10:00:00Z",
  "last_updated": "2025-11-01T10:30:00Z",
  "files_created": ["src/auth/login.ts"],
  "files_modified": ["src/routes/auth.ts"],
  "pid": 123456,
  "log": ".agents/logs/codex-backend-api.log",
  "timeout_ms": 1800000
}
```

**Status possíveis:**
- `initializing`: Iniciando
- `working`: Trabalhando
- `waiting`: Aguardando resposta/recurso
- `blocked`: Bloqueado
- `completed`: Concluído
- `failed`: Falhou
- `timeout`: Timeout

---

### Padrões de Comunicação

#### Pattern 1: Perguntar e Aguardar Resposta

```bash
# Worker pergunta ao subagent
.agents/ask-question.sh "codex-backend-api" "subagent-backend" \
  "Qual bcrypt cost factor usar?" "high"
# Retorna: Question ID: q-1730000000-12345

# Worker entra em polling loop
while true; do
  ANSWER=$(cat .agents/coordination/answers.jsonl | \
    grep '"question_id":"q-1730000000-12345"' | tail -1)

  if [ ! -z "$ANSWER" ]; then
    ANSWER_TEXT=$(echo "$ANSWER" | jq -r '.answer')
    echo "Resposta recebida: $ANSWER_TEXT"
    break
  fi

  sleep 10  # Poll a cada 10 segundos
done
```

#### Pattern 2: Notificar Progresso

```bash
# A cada milestone importante
.agents/notify.sh "codex-backend-api" "progress" "Endpoint /login 60% completo"

# Ao completar
.agents/notify.sh "codex-backend-api" "completion" "Endpoint /login implementado e testado"

# Ao bloquear
.agents/notify.sh "codex-backend-api" "blocker" "Aguardando decisão sobre rate limiting"
```

#### Pattern 3: Atualizar Shared Context

```bash
# Adicionar endpoint ao contrato
NEW_ENDPOINT='{
  "id": "auth-login",
  "path": "/api/auth/login",
  "method": "POST",
  "status": "completed",
  "implemented_by": "codex-backend-api"
}'

jq --argjson endpoint "$NEW_ENDPOINT" \
  '.endpoints += [$endpoint] | .last_updated = "'$(date -Iseconds)'"' \
  .agents/shared-context/api-contracts.json > /tmp/api.json && \
  mv /tmp/api.json .agents/shared-context/api-contracts.json
```

#### Pattern 4: Claim de Recurso (Lock)

```bash
# Antes de editar arquivo
.agents/claim.sh "codex-backend-api" "apps/api/src/routes/auth.ts" \
  "Implementando endpoints de autenticação" 1800
# Retorna: Claim c-1730000200-12347 registered (expires 2025-11-01T11:20:00Z)

# Trabalhar no arquivo
# ...

# Liberar ao finalizar
.agents/release-claim.sh "c-1730000200-12347" "codex-backend-api" \
  "Endpoints implementados"
```

---

## 🎭 Camadas do Sistema

### Camada 1: Orchestrator (Manual/Script)

**Responsabilidade:**
- Inicializar estrutura de `.agents/`
- Definir plano de projeto e decisões estratégicas
- Spawnar subagents
- Monitorar progresso global
- Resolver blockers críticos

**Executado por:**
- Manualmente via terminal
- Script principal de orquestração
- Codex CLI com prompt de orquestração

**Exemplo de prompt:**
```markdown
Você é o Orchestrator Principal deste projeto.

CONTEXTO:
- Projeto: Sistema de pontos e recompensas (GMClinicas)
- Stack: Node.js 22 + Fastify + Next.js + Prisma + PostgreSQL
- Objetivo: Implementar feature completa de autenticação

SUAS TAREFAS:
1. Inicializar .agents/ structure (use scripts/init-agents.sh)
2. Definir contratos iniciais em shared-context/
3. Spawnar subagents (backend, frontend, database)
4. Monitorar progresso via notifications.jsonl
5. Responder perguntas estratégicas (high priority)
6. Resolver blockers

PROTOCOLO:
- Leia .agents/coordination/questions.jsonl a cada 2-3 minutos
- Responda perguntas direcionadas a "main-orchestrator"
- Monitore blockers em notifications.jsonl
- Valide entregas no final
```

---

### Camada 2: Subagents (Codex)

**Responsabilidade:**
- Coordenar área específica (backend, frontend, etc)
- Gerar prompts dinâmicos para workers
- Spawnar workers via spawn-request
- Monitorar workers
- Validar entregas

**Prompt Location:** `prompts/subagents/<nome>.md`

**Estrutura do Prompt:**

```markdown
╔══════════════════════════════════════════════════════════════╗
║         CLAUDE/CODEX SUBAGENT: BACKEND (Codex-only)          ║
╚══════════════════════════════════════════════════════════════╝

Contexto:
- Você coordena o domínio Backend (Fastify + Prisma + PostgreSQL, TS)
- Você pertence à CAMADA 2 (Subagent)
- Leia .agents/shared-context/*, project-plan.json e decisions.jsonl ANTES de agir.
- Especifique workers como spawn-requests (notifications.jsonl)
- Você deve GERAR os prompts dos workers dinamicamente em `prompts/workers/generated/`
- Antes de editar arquivos, faça claim do recurso com `.agents/claim.sh`
- Valide entregas dos seus workers e mantenha polling de `.agents/coordination/*` a cada ≤2 min

Tarefas:
1) Revisar schema inicial definido pelo subagent-database e validar contra PRD
2) Solicitar e coordenar workers para:
   - codex-backend-api-base: server Fastify (health/version) + estrutura base
   - codex-backend-auth: JWT access/refresh + refresh tokens + roles
   - codex-backend-crud: módulos Users, Partners, Rewards
   - codex-backend-ledger: serviços/rotas de saldo e lançamentos
   - codex-backend-redemptions: fluxo transacional de resgate
   - codex-backend-dispatch: geração .txt e envio WA/e-mail
   - codex-backend-audit: middleware de auditoria e logging
3) Garantir que shared-context/api-contracts.json seja atualizado com endpoints concluídos

Protocolo:
- Para cada worker, gere antes o prompt dinâmico em `prompts/workers/generated/<worker-id>.md`
- Depois escreva em `.agents/coordination/notifications.jsonl` um JSON spawn-request:
  {"from":"subagent-backend","type":"spawn-request","worker_id":"codex-backend-api","prompt_path":"prompts/workers/generated/codex-backend-api.md","timeout_ms":1800000}
- Faça perguntas técnicas em questions.jsonl
- Registre decisões em decisions.jsonl quando necessário

Validação:
- Após workers completarem, verifique se as migrações aplicam e API sobe
- Atualize .agents/shared-context/api-contracts.json com endpoints concluídos

Saída esperada:
- Registros em notifications.jsonl (progress/completion)
- Updates em progress/*.json e shared-context/*
```

**Spawning de Workers:**

Subagent gera prompt dinâmico:

```bash
# 1. Gerar prompt do worker
cat > prompts/workers/generated/codex-backend-api.md <<'EOF'
[Prompt completo do worker com contexto específico]
EOF

# 2. Emitir spawn-request
cat >> .agents/coordination/notifications.jsonl <<'EOF'
{"from":"subagent-backend","type":"spawn-request","worker_id":"codex-backend-api","prompt_path":"prompts/workers/generated/codex-backend-api.md","timeout_ms":1800000,"timestamp":"$(date -Iseconds)"}
EOF
```

**Monitoramento de Workers:**

```bash
# Polling loop (a cada 2 minutos)
for i in {1..30}; do
  echo "=== Subagent Backend: Monitoring cycle $i ==="

  # Check perguntas dos workers
  WORKER_QUESTIONS=$(cat .agents/coordination/questions.jsonl | \
    grep '"to":"subagent-backend"' | \
    grep '"from":"codex-backend-' | \
    grep '"status":"waiting"')

  if [ ! -z "$WORKER_QUESTIONS" ]; then
    echo "📬 Workers têm perguntas:"
    echo "$WORKER_QUESTIONS" | jq -r '"[\(.from)] \(.question)"'

    # Processar e responder cada pergunta
    # (via .agents/answer-question.sh)
  fi

  # Check status dos workers
  for worker in codex-backend-api codex-backend-auth codex-backend-crud; do
    STATUS=$(cat .agents/progress/${worker}.json 2>/dev/null | jq -r '.status' || echo "unknown")
    echo "  $worker: $STATUS"
  done

  # Check se todos completaram
  ALL_DONE=true
  for worker in codex-backend-api codex-backend-auth codex-backend-crud; do
    STATUS=$(cat .agents/progress/${worker}.json 2>/dev/null | jq -r '.status' || echo "unknown")
    if [ "$STATUS" != "completed" ]; then
      ALL_DONE=false
      break
    fi
  done

  if [ "$ALL_DONE" = "true" ]; then
    echo "✅ Todos workers completaram!"
    break
  fi

  sleep 120  # 2 minutos
done
```

---

### Camada 3: Workers (Codex)

**Responsabilidade:**
- Implementação técnica específica
- Polling de comunicação (≤2min)
- Validação de shared-context antes de assumir
- Atualização de shared-context ao criar artefatos
- Comunicação via Q&A

**Prompt Location:** `prompts/workers/<nome>.md` ou `prompts/workers/generated/<nome>.md`

**Estrutura do Prompt:**

```markdown
╔══════════════════════════════════════════════════════════════╗
║              CODEX WORKER: codex-backend-api                 ║
║              CAMADA 3 - Executor Técnico                     ║
╚══════════════════════════════════════════════════════════════╝

Você é CAMADA 3. Leia e siga:
- .agents/collective/COLLECTIVE-BRAIN-PROTOCOL.md
- .agents/collective/PROMPT-STYLE-GUIDE.md

Identificação:
- Worker ID: codex-backend-api
- Subagent Pai: subagent-backend
- Área: Backend API Implementation

Objetivo:
Implementar endpoints de autenticação (/login, /register, /logout) conforme contratos em .agents/shared-context/api-contracts.json

DoD (Definition of Done):
- Endpoints implementados com validação e error handling
- Testes unitários cobrindo happy path e edge cases
- api-contracts.json atualizado com status: completed
- Build e testes passando localmente

Contexto relevante:
- Arquivos: apps/api/src/routes/auth.ts, apps/api/src/modules/auth/
- Decisões: d-001 (JWT strategy), td-001 (tech stack)
- Contratos: .agents/shared-context/api-contracts.json (auth-login, auth-register, auth-logout)

Plano de ação:
1) Ler shared-context/api-contracts.json e schemas.json
2) Validar que tabela users existe (senão, perguntar a subagent-backend)
3) Implementar POST /api/auth/login com validação
4) Implementar POST /api/auth/register com bcrypt (cost 12)
5) Implementar POST /api/auth/logout
6) Escrever testes unitários com Vitest
7) Atualizar api-contracts.json com status: completed
8) Notificar completion

Sync Loop (≤2 min):
CRÍTICO: Implemente polling a cada ciclo de trabalho:

```bash
# Loop de trabalho com polling
WORK_CYCLES=0
MAX_CYCLES=30

while [ $WORK_CYCLES -lt $MAX_CYCLES ]; do
  echo "=== Cycle $((WORK_CYCLES + 1)) ==="

  # TRABALHE por ~5 minutos
  # ... implementação ...

  # POLL comunicação
  echo "📡 Polling communication..."

  # Check perguntas para mim
  MY_QUESTIONS=$(cat .agents/coordination/questions.jsonl | \
    grep '"to":"codex-backend-api"' | \
    grep '"status":"waiting"')

  if [ ! -z "$MY_QUESTIONS" ]; then
    echo "📬 Tenho perguntas para responder!"
    # Processar e responder
  fi

  # Check respostas às minhas perguntas
  # ...

  # Atualizar meu progresso
  WORK_CYCLES=$((WORK_CYCLES + 1))
  PROGRESS=$((WORK_CYCLES * 100 / MAX_CYCLES))

  cat > .agents/progress/codex-backend-api.json <<EOF
{
  "agent": "codex-backend-api",
  "status": "working",
  "progress": "$PROGRESS%",
  "last_updated": "$(date -Iseconds)"
}
EOF

  # Se completou, break
  if [ -f "/tmp/codex-backend-api-done.flag" ]; then
    break
  fi
done
```

Artefatos esperados:
- Código em apps/api/src/routes/auth.ts
- Testes em tests/api/auth/
- Atualização de api-contracts.json
- Notificações: progress (a cada 20-30%) e completion (final)

REGRAS CRÍTICAS:
1. ✅ SEMPRE leia shared-context ANTES de assumir estruturas
2. ✅ SEMPRE implemente polling loop (≤2 min)
3. ✅ SEMPRE atualize shared-context ao criar artefatos
4. ✅ SEMPRE notifique progress regularmente
5. ❌ NUNCA assuma estruturas sem validar
6. ❌ NUNCA ignore perguntas direcionadas a você
```

**Loop de Polling Expandido:**

```bash
#!/bin/bash
# Worker: codex-backend-api

echo "🚀 codex-backend-api iniciando..."

# Inicializar
cat > .agents/progress/codex-backend-api.json <<EOF
{"agent":"codex-backend-api","status":"initializing","started_at":"$(date -Iseconds)"}
EOF

# Ler contexto
echo "📖 Lendo shared context..."
SCHEMAS=$(cat .agents/shared-context/schemas.json)
API_CONTRACTS=$(cat .agents/shared-context/api-contracts.json)

# Validar que tabela users existe
USERS_TABLE=$(echo "$SCHEMAS" | jq '.tables.users')
if [ "$USERS_TABLE" = "null" ]; then
  echo "⚠️  Tabela users não existe! Perguntando ao subagent..."
  .agents/ask-question.sh "codex-backend-api" "subagent-backend" \
    "Tabela users não existe no schema. Aguardo codex-backend-db?" "high"

  # Aguardar resposta (polling)
  while true; do
    ANSWER=$(cat .agents/coordination/answers.jsonl | \
      grep '"from":"subagent-backend"' | tail -1)
    if [ ! -z "$ANSWER" ]; then
      echo "✅ Resposta recebida!"
      break
    fi
    sleep 10
  done
fi

# Implementar endpoint /login
echo "💻 Implementando POST /api/auth/login..."

cat > apps/api/src/routes/auth.ts <<'TYPESCRIPT'
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { FastifyInstance } from 'fastify';
import { prisma } from '@/db';

export async function authRoutes(app: FastifyInstance) {
  // POST /api/auth/login
  app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body as { email: string; password: string };

    // Validação
    if (!email || !password) {
      return res.status(400).send({ error: 'Email and password required' });
    }

    // Find user
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).send({ error: 'Invalid credentials' });
    }

    // Verify password
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).send({ error: 'Invalid credentials' });
    }

    // Generate tokens (decisão d-001: access 15min, refresh 7d)
    const accessToken = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET!,
      { expiresIn: '15m' }
    );
    const refreshToken = jwt.sign(
      { userId: user.id },
      process.env.JWT_REFRESH_SECRET!,
      { expiresIn: '7d' }
    );

    return res.send({
      access_token: accessToken,
      refresh_token: refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });
  });

  // POST /api/auth/register
  app.post('/api/auth/register', async (req, res) => {
    const { email, password, name } = req.body as { email: string; password: string; name: string };

    // Validação
    if (!email || !password || !name) {
      return res.status(400).send({ error: 'Email, password and name required' });
    }
    if (password.length < 8) {
      return res.status(400).send({ error: 'Password must be at least 8 characters' });
    }

    // Check email único
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).send({ error: 'Email already registered' });
    }

    // Hash password (bcrypt cost 12 conforme padrão)
    const passwordHash = await bcrypt.hash(password, 12);

    // Create user
    const user = await prisma.user.create({
      data: { email, passwordHash, name, role: 'USER' }
    });

    // Generate tokens
    const accessToken = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET!,
      { expiresIn: '15m' }
    );
    const refreshToken = jwt.sign(
      { userId: user.id },
      process.env.JWT_REFRESH_SECRET!,
      { expiresIn: '7d' }
    );

    return res.status(201).send({
      access_token: accessToken,
      refresh_token: refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });
  });

  // POST /api/auth/logout
  app.post('/api/auth/logout', async (req, res) => {
    // TODO: Invalidar refresh token (implementar blacklist ou rotation)
    return res.send({ success: true });
  });
}
TYPESCRIPT

echo "✅ Endpoints implementados!"

# Notificar progresso
.agents/notify.sh "codex-backend-api" "progress" "Endpoints de auth implementados (60%)"

# Escrever testes
echo "🧪 Escrevendo testes..."

mkdir -p tests/api/auth
cat > tests/api/auth/login.test.ts <<'TYPESCRIPT'
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { build } from '@/app';
import { FastifyInstance } from 'fastify';
import { prisma } from '@/db';
import bcrypt from 'bcrypt';

describe('POST /api/auth/login', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await build();

    // Seed test user
    await prisma.user.create({
      data: {
        email: 'test@example.com',
        passwordHash: await bcrypt.hash('password123', 12),
        name: 'Test User',
        role: 'USER'
      }
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: 'test@example.com' } });
    await app.close();
  });

  it('should login with valid credentials', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: {
        email: 'test@example.com',
        password: 'password123'
      }
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.access_token).toBeDefined();
    expect(body.refresh_token).toBeDefined();
    expect(body.user.email).toBe('test@example.com');
  });

  it('should reject invalid credentials', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: {
        email: 'test@example.com',
        password: 'wrongpassword'
      }
    });

    expect(res.statusCode).toBe(401);
  });
});
TYPESCRIPT

echo "✅ Testes escritos!"

# Notificar progresso
.agents/notify.sh "codex-backend-api" "progress" "Testes de auth implementados (80%)"

# Atualizar api-contracts.json
echo "📝 Atualizando api-contracts.json..."

jq '(.endpoints[] | select(.id=="auth-login")).status = "completed" |
    (.endpoints[] | select(.id=="auth-login")).implemented_by = "codex-backend-api" |
    (.endpoints[] | select(.id=="auth-login")).tests = ["tests/api/auth/login.test.ts"] |
    .last_updated = "'$(date -Iseconds)'"' \
  .agents/shared-context/api-contracts.json > /tmp/api.json && \
  mv /tmp/api.json .agents/shared-context/api-contracts.json

echo "✅ api-contracts.json atualizado!"

# Notificar completion
.agents/notify.sh "codex-backend-api" "completion" \
  "Endpoints de autenticação implementados e testados (3 endpoints, 6 testes)"

# Finalizar
cat > .agents/progress/codex-backend-api.json <<EOF
{
  "agent": "codex-backend-api",
  "status": "completed",
  "completed_at": "$(date -Iseconds)",
  "files_created": [
    "apps/api/src/routes/auth.ts",
    "tests/api/auth/login.test.ts"
  ],
  "endpoints_implemented": ["auth-login", "auth-register", "auth-logout"],
  "tests_added": 6
}
EOF

echo "🎉 codex-backend-api COMPLETO!"
```

---

## 🛠️ Scripts de Coordenação

### `scripts/spawn-codex.sh` - Spawnar Codex Genérico

```bash
#!/usr/bin/env bash
set -euo pipefail

# Usage: scripts/spawn-codex.sh NAME PROMPT_FILE [TIMEOUT_MS]
# Spawns a Codex CLI process in background with logs and PID tracking.

NAME=${1:-}
PROMPT_FILE=${2:-}
TIMEOUT_MS=${3:-1800000}

if [[ -z "${NAME}" || -z "${PROMPT_FILE}" ]]; then
  echo "Usage: $0 NAME PROMPT_FILE [TIMEOUT_MS]" >&2
  exit 1
fi

if [[ ! -f "$PROMPT_FILE" ]]; then
  echo "Prompt file not found: $PROMPT_FILE" >&2
  exit 1
fi

mkdir -p .agents/logs .agents/progress
LOG_FILE=".agents/logs/${NAME}.log"
PID_FILE=".agents/progress/${NAME}.pid"
STATUS_FILE=".agents/progress/${NAME}.json"

ulimit -n 4096 || true

STARTED_AT=$(date -Iseconds)
cat > "$STATUS_FILE" <<EOF
{
  "agent": "${NAME}",
  "status": "starting",
  "started_at": "${STARTED_AT}",
  "last_updated": "${STARTED_AT}"
}
EOF

(
  echo "🚀 Spawning ${NAME} at $(date -Iseconds)"
  echo "--- PROMPT BEGIN ---"
  sed -n '1,200p' "$PROMPT_FILE"
  if [[ $(wc -l < "$PROMPT_FILE") -gt 200 ]]; then
    echo "[...truncated in log preview...]"
  fi
  echo "--- PROMPT END ---"
) >> "$LOG_FILE"

set +e
timeout $(( TIMEOUT_MS / 1000 ))s codex --yolo exec --skip-git-repo-check "$(cat "$PROMPT_FILE")" >> "$LOG_FILE" 2>&1 &
PID=$!
set -e

echo "$PID" > "$PID_FILE"

NOW=$(date -Iseconds)
cat > "$STATUS_FILE" <<EOF
{
  "agent": "${NAME}",
  "status": "running",
  "pid": $PID,
  "log": "${LOG_FILE}",
  "timeout_ms": ${TIMEOUT_MS},
  "last_updated": "${NOW}"
}
EOF

echo "Spawned ${NAME} (pid $PID), logs: ${LOG_FILE}"
```

**Uso:**
```bash
scripts/spawn-codex.sh "codex-backend-api" \
  "prompts/workers/codex-backend-api.md" 1800000
```

---

### `scripts/spawn-subagent.sh` - Spawnar Subagent

```bash
#!/usr/bin/env bash
set -euo pipefail

# Usage: scripts/spawn-subagent.sh NAME

NAME=${1:-}
if [[ -z "${NAME}" ]]; then
  echo "Usage: $0 NAME" >&2
  exit 1
fi

PROMPT_FILE="prompts/subagents/${NAME}.md"
if [[ ! -f "$PROMPT_FILE" ]]; then
  echo "Subagent prompt not found: $PROMPT_FILE" >&2
  exit 1
fi

scripts/spawn-codex.sh "subagent-${NAME}" "$PROMPT_FILE" 1800000
```

**Uso:**
```bash
# Spawnar múltiplos subagents
scripts/spawn-subagent.sh backend &
scripts/spawn-subagent.sh frontend &
scripts/spawn-subagent.sh database &
scripts/spawn-subagent.sh qa-docs &
wait
```

---

### `scripts/process-spawn-requests.sh` - Processar Spawn Requests

```bash
#!/usr/bin/env bash
set -euo pipefail

# Watches .agents/coordination/notifications.jsonl for spawn-request entries
# JSON format expected:
# {"from":"subagent-backend","type":"spawn-request","worker_id":"codex-backend-api","prompt_path":"prompts/workers/codex-backend-api.md","timeout_ms":1800000}

JQ=${JQ:-$HOME/.local/bin/jq}
NOTIFS=.agents/coordination/notifications.jsonl
APPLIED=.agents/progress/spawn-requests-applied.txt
TMP_PROMPTS_DIR=.agents/tmp/prompts
mkdir -p .agents/progress .agents/logs prompts/workers "$TMP_PROMPTS_DIR"
touch "$NOTIFS" "$APPLIED"

echo "📡 Processing spawn requests from $NOTIFS (Ctrl+C to stop)"

process_line() {
  local line="$1"
  # Validate JSON
  if ! echo "$line" | $JQ -e . >/dev/null 2>&1; then
    return 0
  fi
  local type
  type=$(echo "$line" | $JQ -r '.type // empty')
  [[ "$type" == "spawn-request" ]] || return 0

  local wid prompt timeout from prompt_inline
  wid=$(echo "$line" | $JQ -r '.worker_id')
  prompt=$(echo "$line" | $JQ -r '.prompt_path // empty')
  timeout=$(echo "$line" | $JQ -r '.timeout_ms // 1800000')
  from=$(echo "$line" | $JQ -r '.from // "unknown"')
  prompt_inline=$(echo "$line" | $JQ -r '.prompt_inline // empty')

  if grep -q "^${wid}$" "$APPLIED"; then
    echo "⏭️  Already spawned: $wid"
    return 0
  fi
  if [[ -z "$wid" ]]; then
    echo "⚠️  Invalid spawn-request (missing worker_id)"
    return 0
  fi
  if [[ -n "$prompt_inline" && -z "$prompt" ]]; then
    prompt="$TMP_PROMPTS_DIR/${wid}.md"
    printf '%s\n' "$prompt_inline" > "$prompt"
    echo "📝 Wrote inline prompt to $prompt"
  fi
  if [[ -z "$prompt" ]]; then
    echo "⚠️  Missing prompt_path and no prompt_inline provided for $wid"
    return 0
  fi
  if [[ ! -f "$prompt" ]]; then
    echo "⚠️  Prompt path not found: $prompt"
    return 0
  fi

  echo "🚀 Spawning worker $wid from $from using $prompt"
  scripts/spawn-worker.sh "$wid" "$prompt" "$timeout"
  echo "$wid" >> "$APPLIED"
}

# Read existing lines first (idempotent)
while IFS= read -r line; do
  process_line "$line"
done < "$NOTIFS"

# Tail for new ones
tail -n 0 -F "$NOTIFS" | while IFS= read -r line; do
  process_line "$line"
done
```

**Uso:**
```bash
# Rodar em terminal separado
scripts/process-spawn-requests.sh
```

---

### `scripts/monitor-dashboard.sh` - Dashboard CLI

```bash
#!/usr/bin/env bash
set -euo pipefail

watch -n 5 '
clear
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║          3-LAYER AGENT COORDINATION DASHBOARD               ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""

echo "📬 PENDING QUESTIONS (last 5):"
tail -n 200 .agents/coordination/questions.jsonl 2>/dev/null | grep '\''"status":"waiting"'\'' | tail -5 | $HOME/.local/bin/jq -r '\''\"[\(.from) → \(.to)] \(.question)\" | .[0:100]'\'' || echo "  None"
echo ""

echo "🚫 ACTIVE BLOCKERS:"
tail -n 200 .agents/coordination/notifications.jsonl 2>/dev/null | grep '\''"type":"blocker"'\'' | tail -3 | $HOME/.local/bin/jq -r '\''\"[\(.from)] \(.message)\"'\'' || echo "  None"
echo ""

echo "✅ RECENT COMPLETIONS (last 5):"
tail -n 200 .agents/coordination/notifications.jsonl 2>/dev/null | grep '\''"type":"completion"'\'' | tail -5 | $HOME/.local/bin/jq -r '\''\"[\(.from)] \(.message)\" | .[0:100]'\'' || echo "  None"
echo ""

echo "📊 AGENT STATUS:"
if [ -f .agents/progress/main-orchestrator.json ]; then
  echo -n "Main Orchestrator: "
  cat .agents/progress/main-orchestrator.json | $HOME/.local/bin/jq -r '\''\"  \(.status) - \(.phase)\"'\''
else
  echo "Main Orchestrator: unknown"
fi
echo ""
echo "Subagents:"
for f in .agents/progress/subagent-*.json 2>/dev/null; do
  [ -f "$f" ] && cat "$f" | $HOME/.local/bin/jq -r '\''\"  \(.agent): \(.status) (\(.current_phase // \"n/a\"))\"'\''
done || echo "  None active"
echo ""
echo "Codex Workers:"
for f in .agents/progress/codex-*.json 2>/dev/null; do
  [ -f "$f" ] && cat "$f" | $HOME/.local/bin/jq -r '\''\"  \(.agent): \(.status) (\(.progress // \"0%\"))\"'\''
done || echo "  None active"'
```

**Uso:**
```bash
# Terminal dedicado para monitoring
scripts/monitor-dashboard.sh
```

---

## 🔄 Fluxo de Execução

### Execução Completa: Exemplo Real

**Projeto:** Sistema de pontos e recompensas (GMClinicas)
**Feature:** Autenticação completa (backend + frontend + testes)

#### Timeline

```
T=0min: Inicialização
├─ mkdir -p .agents/{coordination,shared-context,progress,logs,collective}
├─ touch .agents/coordination/{questions,answers,notifications,decisions,claims}.jsonl
├─ Criar shared-context iniciais (project-plan.json, tech-decisions.json)
└─ Criar helper scripts (.agents/*.sh)

T=2min: Spawning de Subagents (paralelo)
├─ scripts/spawn-subagent.sh backend &
├─ scripts/spawn-subagent.sh frontend &
├─ scripts/spawn-subagent.sh database &
├─ scripts/spawn-subagent.sh qa-docs &
└─ wait

T=3min: Subagents iniciam
├─ subagent-backend: Lê shared-context, gera prompts de workers
│   ├─ Gera prompts/workers/generated/codex-backend-api.md
│   ├─ Gera prompts/workers/generated/codex-backend-auth.md
│   └─ Emite spawn-requests em notifications.jsonl
│
├─ subagent-frontend: Lê shared-context, gera prompts de workers
│   └─ Emite spawn-requests para workers frontend
│
└─ subagent-database: Lê shared-context
    └─ Emite spawn-request para codex-backend-db

T=4min: process-spawn-requests.sh detecta spawn-requests
├─ Lê notifications.jsonl
├─ Identifica spawn-request para codex-backend-api
├─ Executa: scripts/spawn-worker.sh codex-backend-api prompts/.../codex-backend-api.md
└─ Repete para todos workers

T=5min: Workers iniciam (codex-backend-api)
├─ Lê shared-context/schemas.json
├─ Vê que tabela users NÃO existe
└─ Pergunta: .agents/ask-question.sh codex-backend-api subagent-backend \
      "Tabela users não existe. Aguardo codex-backend-db?" "high"
    → questions.jsonl: {"id":"q-1730000300-12345",...}

T=5.5min: subagent-backend (polling loop)
├─ Lê questions.jsonl
├─ Identifica pergunta de codex-backend-api
├─ Verifica status de codex-backend-db (progress: "creating schema")
└─ Responde: .agents/answer-question.sh q-1730000300-12345 subagent-backend \
      "Sim, aguarde. DB em progresso. Schema users será criado em ~2min"
    → answers.jsonl: {"question_id":"q-1730000300-12345","answer":"Sim...",...}

T=6min: codex-backend-api (polling loop)
├─ Lê answers.jsonl
├─ Encontra resposta para q-1730000300-12345
├─ Entra em wait loop
└─ Poll schemas.json a cada 30s

T=7min: codex-backend-db completa schema
├─ Cria tabela users via Prisma migration
├─ Atualiza shared-context/schemas.json
│   → {"tables":{"users":{...}}}
└─ Notifica: .agents/notify.sh codex-backend-db completion \
      "Schema users criado com sucesso!"
    → notifications.jsonl: {"from":"codex-backend-db","type":"completion",...}

T=7.5min: codex-backend-api (polling loop)
├─ Lê notifications.jsonl
├─ Vê completion de codex-backend-db
├─ Re-lê schemas.json (tabela agora existe!)
└─ Continua implementação de /login

T=10min: codex-backend-api implementa endpoints
├─ Implementa POST /api/auth/login
├─ Implementa POST /api/auth/register
├─ Implementa POST /api/auth/logout
├─ Escreve testes unitários
├─ Notifica progresso: .agents/notify.sh codex-backend-api progress \
│     "Endpoints implementados (60%)"
└─ Notifica progresso: .agents/notify.sh codex-backend-api progress \
      "Testes escritos (80%)"

T=12min: codex-backend-api atualiza shared-context
├─ jq update em api-contracts.json:
│   → {"endpoints":[{"id":"auth-login","status":"completed",...}]}
└─ Notifica completion: .agents/notify.sh codex-backend-api completion \
      "Endpoints de auth implementados e testados (3 endpoints, 6 testes)"
    → notifications.jsonl: {"from":"codex-backend-api","type":"completion",...}

T=13min: subagent-backend (polling loop)
├─ Lê notifications.jsonl
├─ Vê completion de codex-backend-api
├─ Verifica outros workers (codex-backend-auth, codex-backend-crud)
└─ Todos completaram!

T=14min: subagent-backend valida entregas
├─ Lê api-contracts.json (3 endpoints completed? ✓)
├─ Lê logs dos workers (sem erros? ✓)
├─ Executa: npm run build:api (build passa? ✓)
├─ Executa: npm run test:api (testes passam? ✓)
└─ Notifica: .agents/notify.sh subagent-backend completion \
      "Backend auth completo! 3 endpoints + 6 testes. Build OK."

T=20min: subagent-frontend completa
├─ Workers frontend completaram auth pages
├─ Validação OK
└─ Notifica completion

T=22min: subagent-qa completa
├─ Testes e2e passando
└─ CI configurado

T=25min: Feature completa! 🎉
├─ Todos subagents completed
├─ Shared-context consolidado
├─ Build + testes passando
└─ Projeto pronto para deploy
```

---

## 📚 Padrões e Convenções

### Convenções de Nomenclatura

#### IDs

```
Formato: <tipo>-<timestamp>-<random|pid>

Exemplos:
- q-1730000000-12345        # Question ID
- ar-1730000120-12346       # Answer Response ID
- c-1730000200-12347        # Claim ID
- ce-1730000200-12348       # Claim Event ID
- d-001                     # Decision ID (sequencial)
- td-001                    # Tech Decision ID
- BR-AUDIT-001              # Business Rule ID
```

#### Agentes

```
main-orchestrator           # Orchestrator principal
subagent-<área>            # Subagents
  - subagent-backend
  - subagent-frontend
  - subagent-database
  - subagent-integrations
  - subagent-qa-docs
  - subagent-review-backend
  - subagent-review-frontend
  - subagent-review-qa

codex-<área>-<função>      # Workers
  - codex-backend-api
  - codex-backend-auth
  - codex-backend-crud
  - codex-frontend-scaffold
  - codex-frontend-auth-pages
```

---

### Padrão de DoD (Definition of Done)

Cada worker deve ter DoD claro no prompt:

```markdown
DoD (Definition of Done):
- [ ] Código implementado conforme spec
- [ ] Testes unitários cobrindo happy path e edge cases
- [ ] Build passando localmente
- [ ] Testes passando localmente
- [ ] shared-context atualizado (se aplicável)
- [ ] Notificação de completion emitida
- [ ] Sem warnings de lint
```

---

### Padrão de Atualização de Shared Context

**SEMPRE use `jq` para updates atômicos:**

```bash
# ❌ ERRADO: Sobrescrever arquivo
cat > .agents/shared-context/api-contracts.json <<EOF
{...novo conteúdo...}
EOF

# ✅ CORRETO: Update atômico com jq
jq '.endpoints += [novo_endpoint] | .last_updated = "'$(date -Iseconds)'"' \
  .agents/shared-context/api-contracts.json > /tmp/api.json && \
  mv /tmp/api.json .agents/shared-context/api-contracts.json
```

**Pattern para adicionar:**
```bash
NEW_ITEM='{"id":"novo","value":"dados"}'
jq --argjson item "$NEW_ITEM" '.items += [$item]' file.json > /tmp/file.json && mv /tmp/file.json file.json
```

**Pattern para atualizar:**
```bash
jq '(.items[] | select(.id=="existente")).status = "completed"' file.json > /tmp/file.json && mv /tmp/file.json file.json
```

---

### Polling Loop Pattern

**Frequência recomendada:**
- Workers: ≤ 2 minutos
- Subagents: ≤ 2 minutos
- Dashboard: 5 segundos

```bash
# Pattern básico
while true; do
  # TRABALHE
  # ... implementação ...

  # POLL
  # Check perguntas
  MY_QUESTIONS=$(cat .agents/coordination/questions.jsonl | grep '"to":"'$AGENT_ID'"' | grep '"status":"waiting"')
  if [ ! -z "$MY_QUESTIONS" ]; then
    # Processar perguntas
  fi

  # Check respostas
  # ...

  # Atualizar progresso
  # ...

  # Check se completou
  if [ -f "$DONE_FLAG" ]; then
    break
  fi

  sleep 120  # 2 minutos
done
```

---

## 🐛 Troubleshooting

### Problema 1: Worker não responde

**Sintomas:**
- Worker spawned mas não atualiza progress
- Log vazio ou travado

**Diagnóstico:**
```bash
# Check se processo está rodando
ps aux | grep codex

# Check PID file
cat .agents/progress/codex-backend-api.pid

# Check se PID está ativo
kill -0 $(cat .agents/progress/codex-backend-api.pid) && echo "Running" || echo "Dead"

# Check logs
tail -f .agents/logs/codex-backend-api.log
```

**Solução:**
```bash
# Se travado, kill e respawn
kill $(cat .agents/progress/codex-backend-api.pid)
scripts/spawn-worker.sh codex-backend-api prompts/workers/codex-backend-api.md
```

---

### Problema 2: Pergunta não respondida

**Sintomas:**
- Worker fez pergunta mas está aguardando indefinidamente
- questions.jsonl tem status: waiting há muito tempo

**Diagnóstico:**
```bash
# Check perguntas pendentes
cat .agents/coordination/questions.jsonl | grep '"status":"waiting"' | jq .

# Check se destinatário está ativo
cat .agents/progress/subagent-backend.json | jq .status
```

**Solução:**
```bash
# Responder manualmente
.agents/answer-question.sh "q-1730000000-12345" "subagent-backend" \
  "Resposta manual: Use bcrypt cost 12"
```

---

### Problema 3: Shared Context Inconsistente

**Sintomas:**
- Workers assumindo estruturas erradas
- Conflitos de dados

**Diagnóstico:**
```bash
# Verificar integridade
cat .agents/shared-context/api-contracts.json | jq .

# Check última atualização
cat .agents/shared-context/api-contracts.json | jq '.last_updated, .updated_by'
```

**Solução:**
```bash
# Fazer backup
cp .agents/shared-context/api-contracts.json .agents/shared-context/api-contracts.json.bak

# Corrigir manualmente
vim .agents/shared-context/api-contracts.json

# Validar JSON
cat .agents/shared-context/api-contracts.json | jq . > /dev/null && echo "Valid JSON"
```

---

### Problema 4: Claim Expirado

**Sintomas:**
- Worker não consegue editar arquivo
- Mensagem de claim ativo

**Diagnóstico:**
```bash
# Ver claims ativos
scripts/view-claims.sh
```

**Solução:**
```bash
# Liberar claim manualmente
.agents/release-claim.sh "c-1730000200-12347" "admin" "Liberado manualmente"
```

---

## 🚀 Evoluções Futuras

### 1. Message Broker (NATS.io)

Substituir polling por pub/sub:

```
JSONL (backup/audit) + NATS (real-time)
                ↓
Latência: 2min → 10ms
```

**Benefícios:**
- Comunicação real-time
- Menos I/O de disco
- Escalabilidade para centenas de workers

---

### 2. TUI Dashboard (Textual/Python)

Substituir `monitor-dashboard.sh` por TUI interativa:

```python
# tui-dashboard.py
from textual.app import App
from textual.widgets import Header, Footer, DataTable

class OrchDashboard(App):
    def compose(self):
        yield Header()
        yield DataTable()
        yield Footer()

    def on_mount(self):
        # Watch JSONL files
        # Update UI real-time
```

**Features:**
- Tabs (Overview, Agents, Logs, Q&A)
- Responder perguntas inline
- Spawn workers manualmente
- Kill/restart agents

---

### 3. Web Dashboard (Tauri)

Dashboard desktop com interface rica:

```
Tauri (Rust backend + React frontend)
   ↓
- Visualização de DAG de dependências
- Gráficos de progresso
- Logs com syntax highlighting
- Editor de prompts
```

---

### 4. Plugin System

Tornar sistema agnóstico ao projeto:

```typescript
// Plugin: web-fullstack
export class WebFullstackPlugin {
  detect(projectPath: string): DetectionResult
  getSubagents(): SubagentDefinition[]
  getWorkerTemplates(): WorkerTemplate[]
  generatePrompts(context): PromptSet
}
```

**Uso:**
```bash
cd qualquer-projeto
codex-orch init  # Auto-detecta projeto
codex-orch run   # Spawna agentes apropriados
```

---

### 5. Auto-Retry e Recovery

Implementar retry automático para workers falhados:

```bash
# .agents/retry-policy.json
{
  "max_retries": 3,
  "backoff_strategy": "exponential",
  "retry_on": ["timeout", "error"],
  "escalate_after": 3
}
```

---

### 6. Metrics e Observability

Coletar métricas de performance:

```json
{
  "worker": "codex-backend-api",
  "started_at": "2025-11-01T10:00:00Z",
  "completed_at": "2025-11-01T10:12:00Z",
  "duration_seconds": 720,
  "lines_of_code": 150,
  "tests_written": 6,
  "questions_asked": 2,
  "blockers_hit": 0
}
```

**Dashboard com:**
- Tempo médio por worker
- Taxa de sucesso
- Bottlenecks identificados

---

## 📖 Conclusão

Este sistema de orquestração multi-agente via arquivos é uma **solução pragmática e eficaz** para coordenar múltiplos agentes LLM trabalhando em projetos complexos.

**Principais Lições:**

1. **Filesystem como Message Broker funciona** (até centenas de workers)
2. **JSONL append-only** garante auditoria completa
3. **Polling a cada 2min** é suficiente para coordenação
4. **Shared-context como source of truth** evita inconsistências
5. **Scripts bash simples** são suficientes para orquestração

**Quando usar:**
- ✅ Projetos complexos com múltiplas áreas
- ✅ Desenvolvimento paralelo e distribuído
- ✅ Necessidade de auditoria completa
- ✅ Equipe pequena (1-5 pessoas + agentes)

**Quando NÃO usar:**
- ❌ Projetos simples (<10 arquivos)
- ❌ Necessidade de latência <1s
- ❌ Escala massiva (>1000 workers)

---

**Versão:** 2.0
**Data:** 2025-11-01
**Autor:** Matheus (GMClinicas)
**License:** MIT

---

## 🙏 Agradecimentos

Este sistema foi desenvolvido a partir da adaptação do **sistema 3 camadas original** (Claude Code + Codex) para uma versão **Codex-only**, mantendo os mesmos princípios de coordenação mas adaptando a execução para processos background.

**Inspirações:**
- Kubernetes (orchestration patterns)
- Event Sourcing (JSONL append-only)
- Actor Model (message passing)
- Unix Philosophy (small tools, text streams)
