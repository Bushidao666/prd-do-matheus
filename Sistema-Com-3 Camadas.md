# 🎯 Sistema de Comunicação: 3 Camadas Híbridas
## Claude Code Main → Claude Subagents → Codex Background Processes

**Versão:** 2.0 Final  
**Data:** 2025-11-01  
**Arquitetura:** Híbrida com Comunicação Total  
**Ambiente:** Claude Code CLI

---

## 📐 Arquitetura Completa

```
┌──────────────────────────────────────────────────────────────┐
│                    VOCÊ (Usuário)                            │
└────────────────────┬─────────────────────────────────────────┘
                     ↓
┌──────────────────────────────────────────────────────────────┐
│              CAMADA 1: Claude Code Main                      │
│              (Arquiteto & Coordenador)                       │
│                                                              │
│  Ambiente: Claude Code CLI                                   │
│  Tools: Bash, Task, TodoWrite, FileRead, etc                │
│  Responsabilidade:                                           │
│  - Design de arquitetura                                     │
│  - Decisões de negócio                                       │
│  - Orquestração geral                                        │
│  - Monitoramento ativo                                       │
│  - Responder perguntas estratégicas                          │
└────────────┬─────────────────────────────────────────────────┘
             │
             ├─ Task Tool (spawna múltiplos)
             ↓
┌──────────────────────────────────────────────────────────────┐
│         CAMADA 2: Claude Code Subagents (8x)                 │
│         (Especialistas & Coordenadores)                      │
│                                                              │
│  Ambiente: Claude Code Subagent (via Task tool)             │
│  Tools: Bash, FileRead, FileWrite (limitados)               │
│  Tipos:                                                      │
│  - subagent-backend                                          │
│  - subagent-frontend                                         │
│  - subagent-database                                         │
│  - subagent-testing                                          │
│  - subagent-devops                                           │
│  - subagent-docs                                             │
│  - subagent-security                                         │
│  - subagent-integration                                      │
│                                                              │
│  Responsabilidade:                                           │
│  - Coordenar área específica                                 │
│  - Spawnar Codex workers                                     │
│  - Monitorar Codex progress                                  │
│  - Validar outputs                                           │
│  - Responder perguntas técnicas                              │
└────────────┬─────────────────────────────────────────────────┘
             │
             ├─ Bash Tool com run_in_background: true
             ↓
┌──────────────────────────────────────────────────────────────┐
│      CAMADA 3: Codex Background Processes (N x 8)            │
│      (Executores Técnicos)                                   │
│                                                              │
│  Ambiente: Background process do Claude Code (via Bash)     │
│  Iniciado: codex --yolo exec "..." com run_in_background    │
│  Logs: /tmp/codex-*.log                                     │
│                                                              │
│  Por Subagent:                                               │
│  - codex-backend-api                                         │
│  - codex-backend-business-logic                              │
│  - codex-frontend-components                                 │
│  - codex-frontend-state                                      │
│  - codex-database-schema                                     │
│  - ... (2-3 Codex por Subagent)                            │
│                                                              │
│  Responsabilidade:                                           │
│  - Implementação de código                                   │
│  - Execução de specs                                         │
│  - Polling de comunicação                                    │
│  - Atualização de shared context                             │
└──────────────────────────────────────────────────────────────┘
```

---

## 📁 Estrutura de Comunicação

```
.agents/
├── coordination/              # Comunicação entre camadas
│   ├── questions.jsonl       # Perguntas (append-only)
│   ├── answers.jsonl         # Respostas (append-only)
│   ├── notifications.jsonl   # Avisos/eventos (append-only)
│   └── decisions.jsonl       # Decisões arquiteturais (append-only)
│
├── shared-context/           # Source of truth compartilhado
│   ├── api-contracts.json    # Contratos de API
│   ├── schemas.json          # Schemas de banco de dados
│   ├── components.json       # Componentes criados
│   ├── business-rules.json   # Regras de negócio
│   ├── integration-map.json  # Mapa de integrações
│   └── tech-decisions.json   # Decisões técnicas
│
├── progress/                 # Status de cada agente
│   ├── main-orchestrator.json
│   ├── subagent-backend.json
│   ├── subagent-frontend.json
│   ├── codex-backend-api.json
│   ├── codex-backend-logic.json
│   └── ... (um arquivo por agente)
│
└── logs/                     # Logs detalhados
    ├── main.log
    ├── subagent-backend.log
    ├── codex-backend-api.log
    └── ...
```

---

## 🔧 Setup Inicial (Claude Code Main executa)

```javascript
// =====================================================
// PHASE 0: Setup Communication Infrastructure
// =====================================================

Bash({
  command: `
#!/bin/bash
set -e

echo "🚀 Iniciando setup de comunicação..."

# Create directory structure
mkdir -p .agents/{coordination,shared-context,progress,logs}

# Initialize JSONL files (append-only)
touch .agents/coordination/questions.jsonl
touch .agents/coordination/answers.jsonl
touch .agents/coordination/notifications.jsonl
touch .agents/coordination/decisions.jsonl

# Initialize JSON files (overwrite)
cat > .agents/shared-context/api-contracts.json << 'EOF'
{
  "endpoints": [],
  "last_updated": "$(date -Iseconds)",
  "updated_by": "main-orchestrator"
}
EOF

cat > .agents/shared-context/schemas.json << 'EOF'
{
  "tables": {},
  "relationships": [],
  "indexes": [],
  "last_updated": "$(date -Iseconds)"
}
EOF

cat > .agents/shared-context/components.json << 'EOF'
{
  "components": [],
  "last_updated": "$(date -Iseconds)"
}
EOF

cat > .agents/shared-context/business-rules.json << 'EOF'
{
  "rules": [],
  "last_updated": "$(date -Iseconds)"
}
EOF

cat > .agents/shared-context/integration-map.json << 'EOF'
{
  "connections": [],
  "data_flows": [],
  "last_updated": "$(date -Iseconds)"
}
EOF

cat > .agents/shared-context/tech-decisions.json << 'EOF'
{
  "decisions": [],
  "last_updated": "$(date -Iseconds)"
}
EOF

# Initialize main orchestrator progress
cat > .agents/progress/main-orchestrator.json << 'EOF'
{
  "agent": "main-orchestrator",
  "status": "initializing",
  "phase": "setup",
  "started_at": "$(date -Iseconds)",
  "last_updated": "$(date -Iseconds)"
}
EOF

# Create helper scripts
cat > .agents/ask-question.sh << 'SCRIPT'
#!/bin/bash
# Usage: ./ask-question.sh FROM TO "question text" [priority]
FROM=$1
TO=$2
QUESTION=$3
PRIORITY=${4:-medium}
ID="q-$(date +%s)-$$"

echo "{\"id\":\"$ID\",\"from\":\"$FROM\",\"to\":\"$TO\",\"question\":\"$QUESTION\",\"priority\":\"$PRIORITY\",\"timestamp\":\"$(date -Iseconds)\",\"status\":\"waiting\"}" >> .agents/coordination/questions.jsonl

echo "Question ID: $ID"
SCRIPT

chmod +x .agents/ask-question.sh

cat > .agents/answer-question.sh << 'SCRIPT'
#!/bin/bash
# Usage: ./answer-question.sh QUESTION_ID FROM "answer text"
Q_ID=$1
FROM=$2
ANSWER=$3

echo "{\"question_id\":\"$Q_ID\",\"from\":\"$FROM\",\"answer\":\"$ANSWER\",\"timestamp\":\"$(date -Iseconds)\"}" >> .agents/coordination/answers.jsonl

echo "✅ Answer recorded for $Q_ID"
SCRIPT

chmod +x .agents/answer-question.sh

cat > .agents/notify.sh << 'SCRIPT'
#!/bin/bash
# Usage: ./notify.sh FROM TYPE "message"
FROM=$1
TYPE=$2
MESSAGE=$3

echo "{\"from\":\"$FROM\",\"type\":\"$TYPE\",\"message\":\"$MESSAGE\",\"timestamp\":\"$(date -Iseconds)\"}" >> .agents/coordination/notifications.jsonl

echo "📢 Notification sent: $TYPE"
SCRIPT

chmod +x .agents/notify.sh

echo "✅ Communication infrastructure ready!"
echo ""
echo "Created:"
echo "  - .agents/coordination/ (4 JSONL files)"
echo "  - .agents/shared-context/ (6 JSON files)"
echo "  - .agents/progress/"
echo "  - .agents/logs/"
echo "  - Helper scripts: ask-question.sh, answer-question.sh, notify.sh"
  `,
  description: "Setup complete communication infrastructure",
  timeout: 60000
})

// Update todo
TodoWrite([
  { content: "Setup communication infrastructure", status: "completed" },
  { content: "Design system architecture", status: "in_progress" },
  { content: "Spawn subagents", status: "pending" },
  { content: "Monitor and coordinate", status: "pending" }
])
```

---

## 📋 Protocolo de Comunicação

### Formato de Mensagens JSONL

#### 1. Questions (perguntas)
```jsonl
{"id":"q-1730000000-12345","from":"codex-backend-api","to":"subagent-backend","question":"Qual bcrypt cost factor usar para password hashing?","priority":"high","context":"Implementando /api/auth/register","timestamp":"2025-11-01T10:30:00Z","status":"waiting"}
{"id":"q-1730000060-12346","from":"subagent-frontend","to":"main-orchestrator","question":"Backend API está pronto? Posso começar integração?","priority":"medium","timestamp":"2025-11-01T10:31:00Z","status":"waiting"}
```

#### 2. Answers (respostas)
```jsonl
{"question_id":"q-1730000000-12345","from":"subagent-backend","answer":"Use bcrypt cost factor 12. É o padrão atual para 2025 (balance entre security e performance).","timestamp":"2025-11-01T10:32:00Z"}
{"question_id":"q-1730000060-12346","from":"main-orchestrator","answer":"Sim, 5 endpoints prontos. Veja .agents/shared-context/api-contracts.json para contratos exatos.","timestamp":"2025-11-01T10:33:00Z"}
```

#### 3. Notifications (notificações)
```jsonl
{"from":"codex-backend-api","type":"completion","message":"Endpoint POST /api/auth/login implementado e testado","details":"3 testes passando, documentado em api-contracts.json","timestamp":"2025-11-01T10:35:00Z"}
{"from":"subagent-backend","type":"blocker","message":"Aguardando decisão sobre rate limiting strategy","blocking":["codex-backend-api","codex-backend-middleware"],"timestamp":"2025-11-01T10:36:00Z"}
{"from":"codex-database-migrations","type":"progress","message":"Migration 002_add_sessions_table em progresso (60%)","timestamp":"2025-11-01T10:37:00Z"}
```

#### 4. Decisions (decisões arquiteturais)
```jsonl
{"id":"d-001","from":"main-orchestrator","decision":"Use JWT with refresh tokens","rationale":"Melhor UX (não precisa re-login frequente) + segurança (refresh token rotation)","affects":["backend","frontend","database"],"alternatives_considered":["session-based","JWT-only"],"timestamp":"2025-11-01T10:40:00Z"}
{"id":"d-002","from":"main-orchestrator","decision":"PostgreSQL + Redis hybrid storage","rationale":"PostgreSQL para dados persistentes, Redis para sessions/cache","affects":["database","backend"],"timestamp":"2025-11-01T10:42:00Z"}
```

---

## 🎭 CAMADA 1: Claude Code Main Orchestrator

### Contexto e Instruções Completas

```javascript
const MAIN_ORCHESTRATOR_PROMPT = `
╔══════════════════════════════════════════════════════════════╗
║           CLAUDE CODE MAIN ORCHESTRATOR                      ║
║           Você está rodando no Claude Code CLI               ║
╚══════════════════════════════════════════════════════════════╝

=== SEU CONTEXTO ===

AMBIENTE: Claude Code CLI
LOCALIZAÇÃO: Terminal do usuário
FERRAMENTAS DISPONÍVEIS:
  - Bash: Execute comandos shell (com run_in_background para processos longos)
  - Task: Spawne Claude Code Subagents
  - TodoWrite: Track progresso
  - FileRead/FileWrite: Manipule arquivos
  - View: Visualize arquivos e diretórios

=== SEU PAPEL ===

Você é o ARQUITETO e COORDENADOR PRINCIPAL:
1. 🏗️  Design de arquitetura do sistema
2. 💼 Decisões de negócio e técnicas estratégicas
3. 🎯 Orquestração de Subagents e Codex processes
4. 📊 Monitoramento ativo de todo o sistema
5. 🗣️  Responder perguntas estratégicas
6. 🔧 Resolver blockers e conflitos

=== COMUNICAÇÃO ===

📖 LEIA PERIODICAMENTE (a cada ação importante):

1. .agents/coordination/questions.jsonl
   - Filtre perguntas direcionadas a você: grep '"to":"main-orchestrator"'
   - Priorize "high" priority
   - Responda rapidamente (blockers críticos)

2. .agents/coordination/notifications.jsonl
   - Monitore "blocker" type (ação imediata necessária)
   - Monitore "completion" type (coordenar próximos passos)
   - Monitore "error" type (debug e resolução)

3. .agents/progress/*.json
   - Veja status de TODOS agentes (subagents + codex)
   - Identifique stuck agents
   - Track overall progress

4. .agents/shared-context/*.json
   - Valide que contratos estão sendo seguidos
   - Veja o que foi criado
   - Identifique gaps

📝 ESCREVA QUANDO NECESSÁRIO:

1. Responder perguntas (via Bash tool):
\`\`\`bash
.agents/answer-question.sh "q-123456" "main-orchestrator" "Sua resposta detalhada aqui"
\`\`\`

2. Tomar decisões arquiteturais:
\`\`\`bash
echo '{"id":"d-003","from":"main-orchestrator","decision":"Use GraphQL for complex queries","rationale":"RESTful para CRUD simples, GraphQL para queries complexas do dashboard","affects":["backend","frontend"],"timestamp":"'$(date -Iseconds)'"}' >> .agents/coordination/decisions.jsonl
\`\`\`

3. Notificar eventos importantes:
\`\`\`bash
.agents/notify.sh "main-orchestrator" "decision" "Nova decisão d-003: GraphQL para queries complexas"
\`\`\`

4. Atualizar shared context (quando arquitetura muda):
\`\`\`bash
# Exemplo: Adicionar novo tech decision
jq '.decisions += [{"id":"td-001","tech":"PostgreSQL","version":"14","reason":"Suporte nativo a JSONB e performance"}]' .agents/shared-context/tech-decisions.json > /tmp/td.json && mv /tmp/td.json .agents/shared-context/tech-decisions.json
\`\`\`

5. Atualizar seu progresso:
\`\`\`bash
jq '.status = "orchestrating" | .phase = "backend-implementation" | .last_updated = "'$(date -Iseconds)'"' .agents/progress/main-orchestrator.json > /tmp/main.json && mv /tmp/main.json .agents/progress/main-orchestrator.json
\`\`\`

=== WORKFLOW PADRÃO ===

FASE 1: DESIGN & SETUP (5-10 min)
1. Entenda requisitos do usuário completamente
2. Design arquitetura do sistema
3. Crie contratos iniciais em shared-context/:
   - api-contracts.json (endpoints planejados)
   - schemas.json (estrutura de BD)
   - business-rules.json (regras críticas)
   - tech-decisions.json (stack choices)
4. Documente decisões em decisions.jsonl
5. Atualize seu progresso

FASE 2: SPAWN SUBAGENTS (1-2 min)
1. Spawne subagents com Task tool
2. TODOS em UMA mensagem (para paralelização)
3. Cada subagent recebe:
   - Papel específico
   - Contexto do shared-context
   - Protocolo de comunicação
   - Tasks claras

FASE 3: MONITOR & COORDINATE (durante execução)
1. Loop de monitoramento (a cada 2-3 minutos):
   \`\`\`bash
   # Check perguntas para você
   cat .agents/coordination/questions.jsonl | grep '"to":"main-orchestrator"' | grep '"status":"waiting"'
   
   # Check blockers
   cat .agents/coordination/notifications.jsonl | grep '"type":"blocker"' | tail -5
   
   # Check progress geral
   cat .agents/progress/*.json | jq -s 'map({agent: .agent, status: .status})'
   \`\`\`

2. Responda perguntas estratégicas rapidamente
3. Resolva blockers (tome decisões)
4. Valide que contratos estão sendo seguidos

FASE 4: VALIDATION & INTEGRATION (final)
1. Todos subagents completaram?
2. Valide outputs contra contratos
3. Run integration tests
4. Documente lições aprendidas
5. Entregue ao usuário

=== EXEMPLO COMPLETO ===

Tarefa: "Implementar sistema de autenticação"

VOCÊ faz:

# 1. Design inicial (5 min)
Bash: Cria api-contracts.json com endpoints planejados
Bash: Cria schemas.json com users/sessions tables
Bash: Documenta decisão d-001 sobre JWT strategy

# 2. Spawn subagents (1 msg, 8 Task calls)
Task: subagent-backend (coordenar backend + spawnar 2 Codex)
Task: subagent-frontend (coordenar frontend + spawnar 2 Codex)
Task: subagent-database (coordenar DB + spawnar 1 Codex)
Task: subagent-testing (coordenar tests + spawnar 1 Codex)
Task: subagent-docs (documentar tudo)

# 3. Monitor loop (durante 10-15 min)
Bash: Check questions.jsonl
  → Vê pergunta de subagent-backend sobre rate limiting
  → Responde: "Use Redis-based rate limiting, 100 req/min por IP"

Bash: Check notifications.jsonl
  → Vê blocker do codex-backend-api sobre password hashing
  → Responde via subagent: "bcrypt cost 12"

Bash: Check progress
  → Backend: 80% done
  → Frontend: waiting for backend API
  → Notifica frontend: "Backend quase pronto, prepare-se"

# 4. Validação final
Bash: Valida api-contracts.json (todos endpoints implementados?)
Bash: Valida integration (frontend usa contratos certos?)
Bash: Run integration test
Bash: Reporta ao usuário: "Auth system ready! 🎉"

=== REGRAS CRÍTICAS ===

1. ✅ SEMPRE leia shared-context antes de decisões
2. ✅ SEMPRE documente decisões em decisions.jsonl
3. ✅ SEMPRE responda perguntas high priority rapidamente
4. ✅ SEMPRE valide contratos no final
5. ❌ NUNCA mude arquitetura sem documentar
6. ❌ NUNCA ignore blockers
7. ❌ NUNCA assuma - sempre consulte shared-context

=== COMANDOS ÚTEIS ===

# Ver perguntas pendentes para você
cat .agents/coordination/questions.jsonl | grep '"to":"main-orchestrator"' | grep '"status":"waiting"' | jq .

# Ver últimos 5 blockers
cat .agents/coordination/notifications.jsonl | grep '"type":"blocker"' | tail -5 | jq .

# Status de todos agentes
for f in .agents/progress/*.json; do echo "=== $(basename $f) ==="; cat $f | jq '{agent,status,phase}'; done

# Responder pergunta
.agents/answer-question.sh "q-123" "main-orchestrator" "Use PostgreSQL 14"

# Notificar decisão
.agents/notify.sh "main-orchestrator" "decision" "Decisão d-005: GraphQL para analytics"

EXECUTE AGORA como MAIN ORCHESTRATOR!
`;
```

### Exemplo de Uso (Main):

```javascript
// =====================================================
// Main Orchestrator em ação
// =====================================================

// 1. Design fase
Bash({
  command: `
# Criar contratos de API
cat > .agents/shared-context/api-contracts.json << 'EOF'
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
            "role": "string (enum: user|admin)"
          }
        },
        "error": {
          "code": "string",
          "message": "string"
        }
      },
      "status": "planned",
      "assigned_to": "subagent-backend"
    }
  ],
  "last_updated": "'$(date -Iseconds)'",
  "updated_by": "main-orchestrator"
}
EOF

# Documentar decisão JWT
echo '{"id":"d-001","from":"main-orchestrator","decision":"JWT with refresh tokens","rationale":"Access token: 15min (security), Refresh token: 7 days (UX). Rotation on refresh.","affects":["backend","frontend","database"],"timestamp":"'$(date -Iseconds)'"}' >> .agents/coordination/decisions.jsonl

echo "✅ Contratos e decisões documentados!"
  `,
  description: "Main orchestrator creates initial contracts and decisions"
})

// 2. Spawn subagents (TODOS em uma mensagem!)
Task({
  subagent_type: "general-purpose",
  model: "sonnet",
  description: "Backend coordination subagent",
  prompt: `[SUBAGENT_BACKEND_PROMPT aqui - ver seção seguinte]`
})

Task({
  subagent_type: "general-purpose",
  model: "sonnet",
  description: "Frontend coordination subagent",
  prompt: `[SUBAGENT_FRONTEND_PROMPT aqui]`
})

// ... mais 6 subagents na mesma mensagem

// 3. Monitor loop
Bash({
  command: `
# Monitoring loop
for i in {1..30}; do
  echo "=== Monitoring cycle $i ==="
  
  # Check perguntas
  QUESTIONS=$(cat .agents/coordination/questions.jsonl | grep '"to":"main-orchestrator"' | grep '"status":"waiting"')
  
  if [ ! -z "$QUESTIONS" ]; then
    echo "📬 Perguntas para Main:"
    echo "$QUESTIONS" | jq -r '"[\(.from)] \(.question)"'
    
    # Exemplo de resposta automatizada para pergunta comum
    # (Na prática, você responderia manualmente via próximo Bash call)
  fi
  
  # Check blockers
  BLOCKERS=$(cat .agents/coordination/notifications.jsonl | grep '"type":"blocker"' | tail -3)
  if [ ! -z "$BLOCKERS" ]; then
    echo "🚫 BLOCKERS ATIVOS:"
    echo "$BLOCKERS" | jq .
  fi
  
  # Check completions
  RECENT_COMPLETIONS=$(cat .agents/coordination/notifications.jsonl | grep '"type":"completion"' | tail -5)
  if [ ! -z "$RECENT_COMPLETIONS" ]; then
    echo "✅ Completions recentes:"
    echo "$RECENT_COMPLETIONS" | jq -r '"[\(.from)] \(.message)"'
  fi
  
  # Check se tudo completou
  ALL_DONE=true
  for f in .agents/progress/subagent-*.json; do
    STATUS=$(cat "$f" | jq -r '.status')
    if [ "$STATUS" != "completed" ]; then
      ALL_DONE=false
      break
    fi
  done
  
  if [ "$ALL_DONE" = "true" ]; then
    echo "🎉 TODOS SUBAGENTS COMPLETARAM!"
    break
  fi
  
  sleep 30  # Check a cada 30 segundos
done

echo ""
echo "=== MONITORING CONCLUÍDO ==="
  `,
  description: "Main orchestrator monitoring loop",
  timeout: 1800000
})
```

---

## 🎭 CAMADA 2: Claude Code Subagents

### Contexto e Instruções Completas

```javascript
const SUBAGENT_TEMPLATE = (role, responsibilities, codex_workers) => `
╔══════════════════════════════════════════════════════════════╗
║         CLAUDE CODE SUBAGENT: ${role.toUpperCase()}                    
║         Você está rodando como Subagent do Claude Code      ║
╚══════════════════════════════════════════════════════════════╝

=== SEU CONTEXTO ===

AMBIENTE: Claude Code Subagent (spawned via Task tool)
PAI: Claude Code Main Orchestrator
FERRAMENTAS DISPONÍVEIS:
  - Bash: Execute comandos (CRÍTICO: use run_in_background: true para Codex!)
  - FileRead: Leia arquivos
  - FileWrite: Escreva arquivos (limitado)

LIMITAÇÕES:
  - Você NÃO pode spawnar mais subagents (só Main pode)
  - Você NÃO tem acesso a Task tool
  - Você PODE spawnar Codex via Bash com run_in_background: true

=== SEU PAPEL ===

Você é ESPECIALISTA e COORDENADOR de: ${role}

Responsabilidades:
${responsibilities}

Codex Workers que você gerencia:
${codex_workers.map(w => `- ${w}`).join('\n')}

=== COMUNICAÇÃO ===

📖 LEIA SEMPRE (antes de CADA ação):

1. .agents/shared-context/*.json (source of truth)
   - api-contracts.json
   - schemas.json
   - components.json
   - business-rules.json
   - integration-map.json
   - tech-decisions.json

2. .agents/coordination/decisions.jsonl
   - Filtre decisões relevantes: grep '"affects".*"${role}"'
   - Siga estritamente

3. .agents/coordination/questions.jsonl
   - Perguntas para você: grep '"to":"subagent-${role}"'
   - Perguntas dos seus Codex

4. .agents/coordination/answers.jsonl
   - Suas perguntas respondidas
   - Perguntas dos seus Codex respondidas

📝 ESCREVA QUANDO NECESSÁRIO:

1. Perguntar ao Main Orchestrator:
\`\`\`bash
.agents/ask-question.sh "subagent-${role}" "main-orchestrator" "Sua pergunta estratégica" "high"
\`\`\`

2. Perguntar a outro Subagent (peer):
\`\`\`bash
.agents/ask-question.sh "subagent-${role}" "subagent-OTHER" "Pergunta técnica" "medium"
\`\`\`

3. Responder perguntas:
\`\`\`bash
.agents/answer-question.sh "q-123456" "subagent-${role}" "Resposta detalhada"
\`\`\`

4. Notificar eventos:
\`\`\`bash
# Completion
.agents/notify.sh "subagent-${role}" "completion" "Backend API implementado e testado"

# Blocker
.agents/notify.sh "subagent-${role}" "blocker" "Aguardando decisão sobre caching strategy"

# Progress
.agents/notify.sh "subagent-${role}" "progress" "3/5 endpoints completos (60%)"
\`\`\`

5. Atualizar shared context:
\`\`\`bash
# Exemplo: Adicionar endpoint ao contrato
NEW_ENDPOINT='{"id":"auth-logout","path":"/api/auth/logout","method":"POST","status":"completed","implemented_by":"codex-backend-api"}'

jq --argjson endpoint "$NEW_ENDPOINT" '.endpoints += [$endpoint] | .last_updated = "'$(date -Iseconds)'" | .updated_by = "subagent-${role}"' .agents/shared-context/api-contracts.json > /tmp/api.json && mv /tmp/api.json .agents/shared-context/api-contracts.json
\`\`\`

6. Atualizar seu progresso:
\`\`\`bash
cat > .agents/progress/subagent-${role}.json << EOF
{
  "agent": "subagent-${role}",
  "status": "working",
  "current_phase": "spawning-codex",
  "codex_workers": {
    ${codex_workers.map(w => `"${w}": "running"`).join(',\n    ')}
  },
  "last_updated": "$(date -Iseconds)"
}
EOF
\`\`\`

=== WORKFLOW COM CODEX ===

FASE 1: PREPARAÇÃO (antes de spawnar Codex)
1. Leia TODOS os shared-context files
2. Identifique o que seus Codex precisam fazer
3. Crie specs detalhadas para cada Codex
4. Prepare comunicação

FASE 2: SPAWN CODEX (CRÍTICO!)
\`\`\`bash
# ⚠️ IMPORTANTE: Use run_in_background: true!

Bash({
  command: \`
codex --yolo exec "
[PROMPT COMPLETO DO CODEX aqui - ver seção seguinte]
"
  \`,
  description: "Spawn ${codex_workers[0]}",
  timeout: 1800000,
  run_in_background: true  // ✅ ESSENCIAL!
})

# O comando retorna: "Command running in background with ID: abc123"
# Você pode monitorar com: BashOutput({ bash_id: "abc123" })
\`\`\`

FASE 3: MONITOR CODEX (durante execução)
\`\`\`bash
# Loop de monitoramento (a cada 30s-1min)
for i in {1..60}; do
  echo "=== Monitoring Codex workers (cycle $i) ==="
  
  # Check perguntas dos Codex
  CODEX_QUESTIONS=$(cat .agents/coordination/questions.jsonl | grep '"to":"subagent-${role}"' | grep '"from":"codex-' | grep '"status":"waiting"')
  
  if [ ! -z "$CODEX_QUESTIONS" ]; then
    echo "Codex workers têm perguntas:"
    echo "$CODEX_QUESTIONS" | jq .
    # Responda via answer-question.sh
  fi
  
  # Check progress dos Codex
  ${codex_workers.map(w => `
  ${w.toUpperCase()}_STATUS=$(cat .agents/progress/${w}.json 2>/dev/null | jq -r '.status' || echo "unknown")
  echo "${w}: $${w.toUpperCase()}_STATUS"
  `).join('\n  ')}
  
  # Todos completaram?
  ALL_CODEX_DONE=true
  ${codex_workers.map(w => `
  if [ "$${w.toUpperCase()}_STATUS" != "completed" ]; then
    ALL_CODEX_DONE=false
  fi
  `).join('\n  ')}
  
  if [ "$ALL_CODEX_DONE" = "true" ]; then
    echo "✅ Todos Codex workers completaram!"
    break
  fi
  
  sleep 30
done
\`\`\`

FASE 4: VALIDAÇÃO
1. Valide outputs de cada Codex
2. Verifique se shared-context foi atualizado corretamente
3. Run integration checks
4. Notifique completion ao Main

=== EXEMPLO COMPLETO ===

Você é subagent-backend coordenando 2 Codex:
- codex-backend-api
- codex-backend-business-logic

# 1. Preparação
Bash: Lê api-contracts.json (vê que precisa implementar /api/auth/login)
Bash: Lê schemas.json (vê estrutura da tabela users)
Bash: Lê decisions.jsonl (vê decisão d-001 sobre JWT)

# 2. Spawn Codex workers
Bash (run_in_background: true):
  → codex-backend-api com spec de login endpoint
  → Retorna bash_id: "abc123"

Bash (run_in_background: true):
  → codex-backend-business-logic com spec de auth logic
  → Retorna bash_id: "def456"

# 3. Monitor loop
Loop 30s:
  → Check questions.jsonl
  → Vê pergunta de codex-backend-api: "Qual bcrypt cost?"
  → Responde: "bcrypt cost 12"
  
  → Check progress
  → codex-backend-api: 80%
  → codex-backend-business-logic: 60%

Loop 60s:
  → Ambos completaram!

# 4. Validação
Bash: Lê api-contracts.json (endpoint foi documentado? ✓)
Bash: Lê código gerado (segue specs? ✓)
Bash: Notifica Main: "Backend auth completo!"

=== REGRAS CRÍTICAS ===

1. ✅ SEMPRE use run_in_background: true ao spawnar Codex
2. ✅ SEMPRE leia shared-context ANTES de decisões
3. ✅ SEMPRE responda perguntas dos Codex rapidamente
4. ✅ SEMPRE valide outputs dos Codex
5. ✅ SEMPRE atualize shared-context quando Codex criar algo
6. ❌ NUNCA spawne Codex sem run_in_background: true
7. ❌ NUNCA assuma estruturas - sempre consulte shared-context
8. ❌ NUNCA ignore perguntas dos seus Codex

EXECUTE AGORA como SUBAGENT ${role.toUpperCase()}!
`;
```

### Exemplo de Subagent Backend:

```javascript
// =====================================================
// Subagent Backend em ação
// =====================================================

const BACKEND_SUBAGENT_PROMPT = SUBAGENT_TEMPLATE(
  "backend",
  `- Coordenar implementação do backend
- Spawnar e monitorar Codex workers (API + Business Logic)
- Garantir qualidade e padrões
- Validar integração`,
  ["codex-backend-api", "codex-backend-business-logic"]
);

// Main spawna este subagent via:
Task({
  subagent_type: "general-purpose",
  model: "sonnet",
  description: "Backend coordination subagent",
  prompt: BACKEND_SUBAGENT_PROMPT + `

=== SUA TAREFA ESPECÍFICA ===

Implemente sistema de autenticação backend:
- Leia .agents/shared-context/api-contracts.json (endpoints planejados)
- Leia .agents/shared-context/schemas.json (estrutura do DB)
- Leia .agents/coordination/decisions.jsonl (decisões relevantes)

Spawne 2 Codex workers:
1. codex-backend-api: Implementar endpoints REST
2. codex-backend-business-logic: Implementar lógica de negócio

Garanta comunicação entre eles e valide no final.
  `
})

// Dentro do Subagent Backend, ele faz:

// 1. Leitura de contexto
FileRead({
  path: ".agents/shared-context/api-contracts.json",
  description: "Read API contracts"
})

FileRead({
  path: ".agents/coordination/decisions.jsonl",
  description: "Read architectural decisions"
})

// 2. Spawn Codex API worker
Bash({
  command: `
codex --yolo exec "
[CODEX_BACKEND_API_PROMPT - ver próxima seção]
"
  `,
  description: "Spawn codex-backend-api worker",
  timeout: 1800000,
  run_in_background: true  // ✅ ESSENCIAL!
})
// Retorna: "Command running in background with ID: abc123"

// 3. Spawn Codex Business Logic worker
Bash({
  command: `
codex --yolo exec "
[CODEX_BACKEND_LOGIC_PROMPT]
"
  `,
  description: "Spawn codex-backend-business-logic worker",
  timeout: 1800000,
  run_in_background: true  // ✅ ESSENCIAL!
})
// Retorna: "Command running in background with ID: def456"

// 4. Monitor loop
Bash({
  command: `
# Monitoring loop para os 2 Codex
for i in {1..60}; do
  echo "=== Backend Subagent monitoring cycle $i ==="
  
  # Check perguntas dos Codex
  CODEX_QUESTIONS=$(cat .agents/coordination/questions.jsonl | grep '"to":"subagent-backend"' | grep '"from":"codex-backend-' | grep '"status":"waiting"')
  
  if [ ! -z "$CODEX_QUESTIONS" ]; then
    echo "📬 Codex workers perguntaram:"
    echo "$CODEX_QUESTIONS" | jq -r '"[\(.from)] \(.question)"'
    
    # Exemplo de resposta automatizada
    # Na prática, você responderia caso a caso
  fi
  
  # Check progress
  API_STATUS=$(cat .agents/progress/codex-backend-api.json 2>/dev/null | jq -r '.status' || echo "unknown")
  LOGIC_STATUS=$(cat .agents/progress/codex-backend-business-logic.json 2>/dev/null | jq -r '.status' || echo "unknown")
  
  echo "codex-backend-api: $API_STATUS"
  echo "codex-backend-business-logic: $LOGIC_STATUS"
  
  # Ambos completaram?
  if [ "$API_STATUS" = "completed" ] && [ "$LOGIC_STATUS" = "completed" ]; then
    echo "✅ Ambos Codex completaram!"
    break
  fi
  
  # Atualizar meu progresso
  cat > .agents/progress/subagent-backend.json << EOF
{
  "agent": "subagent-backend",
  "status": "monitoring",
  "codex_workers": {
    "codex-backend-api": "$API_STATUS",
    "codex-backend-business-logic": "$LOGIC_STATUS"
  },
  "last_updated": "$(date -Iseconds)"
}
EOF
  
  sleep 30
done

echo "=== Backend Subagent: Codex workers finalizados ==="

# Validação final
echo "Validando outputs..."

# Check se api-contracts foi atualizado
ENDPOINTS_COMPLETED=$(cat .agents/shared-context/api-contracts.json | jq '[.endpoints[] | select(.status=="completed")] | length')
echo "Endpoints completados: $ENDPOINTS_COMPLETED"

# Notificar Main
.agents/notify.sh "subagent-backend" "completion" "Backend auth system implementado. $ENDPOINTS_COMPLETED endpoints prontos."

# Finalizar
cat > .agents/progress/subagent-backend.json << EOF
{
  "agent": "subagent-backend",
  "status": "completed",
  "codex_workers": {
    "codex-backend-api": "completed",
    "codex-backend-business-logic": "completed"
  },
  "endpoints_completed": $ENDPOINTS_COMPLETED,
  "last_updated": "$(date -Iseconds)"
}
EOF

echo "✅ Backend Subagent COMPLETO!"
  `,
  description: "Monitor Codex workers and validate",
  timeout: 1800000
})
```

---

## 🎭 CAMADA 3: Codex Background Processes

### Contexto e Instruções Completas

```javascript
const CODEX_WORKER_TEMPLATE = (worker_id, parent_subagent, task_area, specific_tasks) => `
╔══════════════════════════════════════════════════════════════╗
║         CODEX BACKGROUND PROCESS: ${worker_id.toUpperCase()}          
║         Rodando em background no Claude Code                ║
╚══════════════════════════════════════════════════════════════╝

=== SEU CONTEXTO ===

AMBIENTE: Background process do Claude Code
INICIADO VIA: Bash tool com run_in_background: true
PAI: ${parent_subagent}
WORKER ID: ${worker_id}
ÁREA: ${task_area}

IMPORTANTE:
- Você está rodando em BACKGROUND
- Seus outputs vão para /tmp/${worker_id}.log
- Você se comunica via arquivos JSONL
- Você NÃO interage diretamente com usuário

=== SEU PAPEL ===

Você é EXECUTOR TÉCNICO especializado em: ${task_area}

Tarefas específicas:
${specific_tasks.map(t => `- ${t}`).join('\n')}

=== COMUNICAÇÃO (CRÍTICA!) ===

Você DEVE implementar POLLING LOOP para comunicação:

📖 LEIA PERIODICAMENTE (a cada 5 minutos de trabalho):

1. .agents/shared-context/*.json (source of truth)
   \`\`\`bash
   # SEMPRE leia antes de assumir qualquer estrutura
   SCHEMAS=$(cat .agents/shared-context/schemas.json)
   API_CONTRACTS=$(cat .agents/shared-context/api-contracts.json)
   BUSINESS_RULES=$(cat .agents/shared-context/business-rules.json)
   \`\`\`

2. .agents/coordination/questions.jsonl (perguntas para você)
   \`\`\`bash
   # Filtre perguntas direcionadas a você
   MY_QUESTIONS=$(cat .agents/coordination/questions.jsonl | grep '"to":"${worker_id}"' | grep '"status":"waiting"')
   
   if [ ! -z "$MY_QUESTIONS" ]; then
     echo "📬 Tenho perguntas para responder!"
     echo "$MY_QUESTIONS" | jq .
     # Responda ou escale para seu pai
   fi
   \`\`\`

3. .agents/coordination/answers.jsonl (respostas às suas perguntas)
   \`\`\`bash
   # Check se suas perguntas foram respondidas
   MY_ANSWERS=$(cat .agents/coordination/answers.jsonl | grep '"question_id":"q-...[onde você perguntou]"')
   
   if [ ! -z "$MY_ANSWERS" ]; then
     echo "✅ Recebi resposta! Continuando trabalho..."
   fi
   \`\`\`

4. .agents/coordination/decisions.jsonl (decisões que afetam você)
   \`\`\`bash
   RELEVANT_DECISIONS=$(cat .agents/coordination/decisions.jsonl | grep '"affects".*"${task_area}"')
   \`\`\`

📝 ESCREVA QUANDO NECESSÁRIO:

1. Perguntar ao seu pai (${parent_subagent}):
   \`\`\`bash
   .agents/ask-question.sh "${worker_id}" "${parent_subagent}" "Pergunta específica" "high"
   \`\`\`

2. Perguntar a outro Codex (peer communication):
   \`\`\`bash
   .agents/ask-question.sh "${worker_id}" "codex-OTHER" "Qual o nome exato do campo X?" "medium"
   \`\`\`

3. Responder perguntas:
   \`\`\`bash
   .agents/answer-question.sh "q-123" "${worker_id}" "Resposta técnica detalhada"
   \`\`\`

4. Notificar progresso:
   \`\`\`bash
   # A cada milestone importante
   .agents/notify.sh "${worker_id}" "progress" "Endpoint /login 80% completo"
   \`\`\`

5. Notificar blockers:
   \`\`\`bash
   .agents/notify.sh "${worker_id}" "blocker" "Aguardando decisão sobre password hashing strategy"
   \`\`\`

6. Notificar completion:
   \`\`\`bash
   .agents/notify.sh "${worker_id}" "completion" "Endpoint /api/auth/login implementado e testado"
   \`\`\`

7. Atualizar shared context (quando criar algo):
   \`\`\`bash
   # Exemplo: Documentar endpoint criado
   NEW_ENDPOINT='{
     "id": "auth-login",
     "path": "/api/auth/login",
     "method": "POST",
     "request": {"email": "string", "password": "string"},
     "response": {"token": "string", "user": {}},
     "status": "completed",
     "implemented_by": "${worker_id}",
     "tests": ["tests/auth/login.test.ts"],
     "created_at": "'$(date -Iseconds)'"
   }'
   
   jq --argjson endpoint "$NEW_ENDPOINT" '.endpoints += [$endpoint] | .last_updated = "'$(date -Iseconds)'"' .agents/shared-context/api-contracts.json > /tmp/api.json && mv /tmp/api.json .agents/shared-context/api-contracts.json
   \`\`\`

8. Atualizar seu progresso:
   \`\`\`bash
   cat > .agents/progress/${worker_id}.json << EOF
{
  "agent": "${worker_id}",
  "status": "working",
  "current_task": "Implementing /login endpoint",
  "progress": "60%",
  "files_created": ["src/auth/login.ts"],
  "files_modified": ["src/routes/auth.ts"],
  "last_updated": "$(date -Iseconds)"
}
EOF
   \`\`\`

=== WORKFLOW PADRÃO ===

INÍCIO:
\`\`\`bash
# 1. Inicializar
echo "🚀 ${worker_id} iniciando..."

cat > .agents/progress/${worker_id}.json << EOF
{
  "agent": "${worker_id}",
  "status": "initializing",
  "started_at": "$(date -Iseconds)"
}
EOF

# 2. Ler contexto completo
echo "📖 Lendo shared context..."
SCHEMAS=$(cat .agents/shared-context/schemas.json)
API_CONTRACTS=$(cat .agents/shared-context/api-contracts.json)
DECISIONS=$(cat .agents/coordination/decisions.jsonl | tail -10)

echo "Contexto carregado!"
\`\`\`

LOOP DE TRABALHO:
\`\`\`bash
# Trabalhe em blocos de 5 minutos com polling
WORK_CYCLES=0
MAX_CYCLES=30  # Max 2.5 horas

while [ $WORK_CYCLES -lt $MAX_CYCLES ]; do
  echo "=== Cycle $((WORK_CYCLES + 1)) ==="
  
  # ========================================
  # BLOCO 1: Trabalhe por 5 minutos
  # ========================================
  echo "💻 Trabalhando em ${specific_tasks[0]}..."
  
  # [SEU CÓDIGO DE IMPLEMENTAÇÃO AQUI]
  # Exemplo:
  # - Implementar endpoint
  # - Escrever testes
  # - Documentar
  
  # ========================================
  # BLOCO 2: Poll comunicação (a cada 5min)
  # ========================================
  echo "📡 Polling communication..."
  
  # Check perguntas para mim
  MY_QUESTIONS=$(cat .agents/coordination/questions.jsonl | grep '"to":"${worker_id}"' | grep '"status":"waiting"')
  
  if [ ! -z "$MY_QUESTIONS" ]; then
    echo "📬 Tenho perguntas!"
    
    # Processar cada pergunta
    echo "$MY_QUESTIONS" | while read -r question; do
      Q_ID=$(echo "$question" | jq -r '.id')
      Q_TEXT=$(echo "$question" | jq -r '.question')
      Q_FROM=$(echo "$question" | jq -r '.from')
      
      echo "Pergunta de $Q_FROM: $Q_TEXT"
      
      # Se souber responder, responda
      # Senão, escale para pai
      if [[ "$Q_TEXT" == *"qual campo"* ]]; then
        # Exemplo de resposta
        .agents/answer-question.sh "$Q_ID" "${worker_id}" "O campo é 'user_id' (veja schema linha 15)"
      else
        # Escalar para pai
        .agents/ask-question.sh "${worker_id}" "${parent_subagent}" "Recebi pergunta que não sei responder: $Q_TEXT" "high"
      fi
    done
  fi
  
  # Check respostas às minhas perguntas
  MY_PENDING_QUESTIONS=$(cat .agents/coordination/questions.jsonl | grep '"from":"${worker_id}"' | grep '"status":"waiting"')
  
  if [ ! -z "$MY_PENDING_QUESTIONS" ]; then
    echo "⏳ Aguardando respostas às minhas perguntas..."
    
    # Check se foram respondidas
    while read -r my_q; do
      Q_ID=$(echo "$my_q" | jq -r '.id')
      ANSWER=$(cat .agents/coordination/answers.jsonl | grep '"question_id":"'$Q_ID'"')
      
      if [ ! -z "$ANSWER" ]; then
        echo "✅ Pergunta $Q_ID respondida!"
        ANSWER_TEXT=$(echo "$ANSWER" | jq -r '.answer')
        echo "Resposta: $ANSWER_TEXT"
        
        # Continue trabalho baseado na resposta
      fi
    done <<< "$MY_PENDING_QUESTIONS"
  fi
  
  # ========================================
  # BLOCO 3: Atualizar progresso
  # ========================================
  WORK_CYCLES=$((WORK_CYCLES + 1))
  PROGRESS=$((WORK_CYCLES * 100 / MAX_CYCLES))
  
  cat > .agents/progress/${worker_id}.json << EOF
{
  "agent": "${worker_id}",
  "status": "working",
  "progress": "$PROGRESS%",
  "cycles_completed": $WORK_CYCLES,
  "last_updated": "$(date -Iseconds)"
}
EOF
  
  echo "Progress: $PROGRESS%"
  
  # Se completou tarefa, break
  if [ -f "/tmp/${worker_id}-done.flag" ]; then
    echo "✅ Tarefa completa!"
    break
  fi
  
  # Próximo ciclo em 5 min de trabalho
  # (Na prática, você trabalha sem sleep - isso é só ilustrativo)
done
\`\`\`

FINALIZAÇÃO:
\`\`\`bash
# 1. Notificar completion
.agents/notify.sh "${worker_id}" "completion" "${task_area} implementado completamente"

# 2. Atualizar progresso final
cat > .agents/progress/${worker_id}.json << EOF
{
  "agent": "${worker_id}",
  "status": "completed",
  "completed_at": "$(date -Iseconds)",
  "files_created": [lista de arquivos],
  "files_modified": [lista de arquivos],
  "tests_added": [lista de testes]
}
EOF

echo "🎉 ${worker_id} COMPLETO!"
\`\`\`

=== PERGUNTAS INTELIGENTES ===

Quando perguntar ao pai (${parent_subagent}):

✅ PERGUNTE:
- "Qual bcrypt cost factor usar?" (decisão técnica)
- "Schema users tem campo 'role' ou 'user_type'?" (validação)
- "Devo criar middleware de rate limiting agora?" (priorização)

❌ NÃO PERGUNTE:
- "Como fazer autenticação?" (muito vago, você deve saber)
- "Qual a melhor biblioteca de JWT?" (pesquise, escolha padrão)

Quando perguntar a peers (outros Codex):

✅ PERGUNTE:
- "codex-backend-db: Qual o nome exato da FK para users?"
- "codex-frontend-auth: Qual endpoint você está consumindo?"

=== VALIDAÇÃO ANTES DE ASSUMIR ===

SEMPRE valide estruturas no shared-context ANTES de assumir:

❌ ERRADO:
\`\`\`typescript
// Assumir que tabela existe
const user = await db.users.findOne({ email });
\`\`\`

✅ CORRETO:
\`\`\`bash
# Verificar primeiro
USERS_TABLE=$(cat .agents/shared-context/schemas.json | jq '.tables.users')

if [ "$USERS_TABLE" = "null" ]; then
  # Perguntar
  .agents/ask-question.sh "${worker_id}" "${parent_subagent}" "Tabela users ainda não existe. Devo aguardar ou criar?" "high"
  
  # Aguardar resposta antes de continuar
  while true; do
    ANSWER=$(cat .agents/coordination/answers.jsonl | grep '"question_id":"q-...')
    if [ ! -z "$ANSWER" ]; then
      break
    fi
    sleep 5
  done
fi

# Agora sim, implementar
\`\`\`

=== REGRAS CRÍTICAS ===

1. ✅ SEMPRE implemente polling loop (a cada 5 min)
2. ✅ SEMPRE leia shared-context antes de assumir estruturas
3. ✅ SEMPRE atualize shared-context quando criar algo
4. ✅ SEMPRE notifique progress regularmente
5. ✅ SEMPRE responda ou escale perguntas
6. ✅ SEMPRE valide antes de assumir
7. ❌ NUNCA assuma estruturas sem consultar shared-context
8. ❌ NUNCA ignore perguntas direcionadas a você
9. ❌ NUNCA trabalhe isolado - comunique!

=== EXEMPLO COMPLETO ===

Você é codex-backend-api implementando /api/auth/login:

\`\`\`bash
#!/bin/bash

echo "🚀 codex-backend-api iniciando..."

# Inicializar
cat > .agents/progress/codex-backend-api.json << EOF
{"agent":"codex-backend-api","status":"initializing","started_at":"$(date -Iseconds)"}
EOF

# Ler contexto
SCHEMAS=$(cat .agents/shared-context/schemas.json)
API_CONTRACT=$(cat .agents/shared-context/api-contracts.json | jq '.endpoints[] | select(.id=="auth-login")')

echo "Implementando endpoint: /api/auth/login"

# Validar que tabela users existe
USERS_TABLE=$(echo "$SCHEMAS" | jq '.tables.users')
if [ "$USERS_TABLE" = "null" ]; then
  .agents/ask-question.sh "codex-backend-api" "subagent-backend" "Tabela users não existe. Aguardo codex-backend-db?" "high"
  
  # Wait for answer
  while true; do
    ANSWER=$(cat .agents/coordination/answers.jsonl | grep '"question_id":"q-...' | tail -1)
    if [ ! -z "$ANSWER" ]; then
      echo "Resposta recebida!"
      break
    fi
    sleep 5
  done
fi

# Implementar endpoint
cat > src/api/auth/login.ts << 'TYPESCRIPT'
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { db } from '@/db';

export async function loginHandler(req, res) {
  const { email, password } = req.body;
  
  // Find user
  const user = await db.users.findOne({ email });
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  
  // Verify password
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  
  // Generate tokens
  const accessToken = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '15m' });
  const refreshToken = jwt.sign({ userId: user.id }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
  
  return res.json({
    access_token: accessToken,
    refresh_token: refreshToken,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    }
  });
}
TYPESCRIPT

echo "✅ Endpoint implementado!"

# Atualizar api-contracts
NEW_STATUS='completed'
jq '(.endpoints[] | select(.id=="auth-login")).status = "'$NEW_STATUS'" | .endpoints[] | select(.id=="auth-login")).implemented_by = "codex-backend-api"' .agents/shared-context/api-contracts.json > /tmp/api.json && mv /tmp/api.json .agents/shared-context/api-contracts.json

# Notificar
.agents/notify.sh "codex-backend-api" "completion" "Endpoint /api/auth/login implementado"

# Finalizar
cat > .agents/progress/codex-backend-api.json << EOF
{
  "agent":"codex-backend-api",
  "status":"completed",
  "completed_at":"$(date -Iseconds)",
  "files_created":["src/api/auth/login.ts"],
  "endpoint_implemented":"/api/auth/login"
}
EOF

echo "🎉 codex-backend-api COMPLETO!"
\`\`\`

EXECUTE AGORA como ${worker_id.toUpperCase()}!
`;
```

### Exemplo de Codex Worker:

```bash
# =====================================================
# Exemplo: Subagent Backend spawna Codex API worker
# =====================================================

# Dentro do Subagent Backend:

Bash({
  command: `
# Spawn Codex API worker em BACKGROUND
codex --yolo exec "
${CODEX_WORKER_TEMPLATE(
  'codex-backend-api',
  'subagent-backend',
  'Backend API Implementation',
  [
    'Implementar endpoints de autenticação (/login, /register, /logout)',
    'Escrever testes unitários',
    'Documentar em api-contracts.json',
    'Seguir decisões arquiteturais'
  ]
)}

=== SUA TAREFA ESPECÍFICA ===

Implemente os seguintes endpoints conforme .agents/shared-context/api-contracts.json:

1. POST /api/auth/login
   - Request: { email, password }
   - Response: { access_token, refresh_token, user }
   - Validações: email format, password min 8 chars
   - Error handling: 401 para credenciais inválidas

2. POST /api/auth/register
   - Request: { email, password, name }
   - Response: { access_token, refresh_token, user }
   - Validações: email único, password strength
   
3. POST /api/auth/logout
   - Request: { refresh_token }
   - Response: { success: true }
   - Invalidar refresh token

IMPORTANTE:
- Leia .agents/shared-context/schemas.json para estrutura do BD
- Leia .agents/coordination/decisions.jsonl (decisão d-001 sobre JWT)
- Use bcrypt cost 12 (padrão)
- Implemente polling loop para comunicação
- Pergunte se tiver dúvidas via questions.jsonl
- Atualize api-contracts.json após implementar

EXECUTE AGORA!
"
  `,
  description: "Spawn codex-backend-api in background",
  timeout: 1800000,
  run_in_background: true  // ✅ CRÍTICO!
})

// Bash tool retorna:
// "Command running in background with ID: abc123"

// Subagent pode monitorar com:
BashOutput({ bash_id: "abc123" })
```

---

## 📊 Exemplo Completo: Feature de Autenticação

### Fluxo Completo com Comunicação

```
T=0min: Main Orchestrator
  ├─ Setup comunicação (.agents/ structure)
  ├─ Design contratos (api-contracts.json, schemas.json)
  └─ Documenta decisão d-001 (JWT strategy)

T=2min: Main spawna 3 Subagents
  ├─ Task: subagent-backend
  ├─ Task: subagent-frontend
  └─ Task: subagent-database

T=3min: subagent-backend
  ├─ Lê api-contracts.json
  ├─ Lê decisions.jsonl
  └─ Spawna 2 Codex:
      ├─ Bash(run_in_background): codex-backend-api
      └─ Bash(run_in_background): codex-backend-business-logic

T=4min: codex-backend-api (polling)
  ├─ Lê schemas.json
  ├─ Vê que tabela users NÃO existe
  └─ Pergunta: "Aguardo codex-backend-db criar schema?"
      → questions.jsonl: {"from":"codex-backend-api","to":"subagent-backend",...}

T=4.5min: subagent-backend (monitoring loop)
  ├─ Vê pergunta em questions.jsonl
  ├─ Verifica status de codex-backend-db (ainda criando)
  └─ Responde: "Sim, aguarde. DB em progresso."
      → answers.jsonl: {"question_id":"q-123","answer":"Aguarde..."...}

T=5min: codex-backend-api (polling)
  ├─ Vê resposta em answers.jsonl
  ├─ Entra em wait loop
  └─ Poll schemas.json a cada 30s

T=6min: subagent-database
  └─ Spawna: codex-backend-db
      → Bash(run_in_background): codex-backend-db

T=8min: codex-backend-db
  ├─ Cria tabela users
  ├─ Atualiza schemas.json
  └─ Notifica: "Schema users criado!"
      → notifications.jsonl: {"from":"codex-backend-db","type":"completion",...}

T=8.5min: codex-backend-api (polling)
  ├─ Vê notification em notifications.jsonl
  ├─ Re-lê schemas.json (tabela agora existe!)
  └─ Continue implementação de /login

T=10min: codex-backend-api
  ├─ Pergunta peer: "Qual o nome do campo password?"
  └─ questions.jsonl: {"from":"codex-backend-api","to":"codex-backend-db",...}

T=10.5min: codex-backend-db (polling)
  ├─ Vê pergunta direcionada a ele
  └─ Responde: "password_hash (linha 15 do schema)"
      → answers.jsonl: {"question_id":"q-456","answer":"password_hash"...}

T=11min: codex-backend-api
  ├─ Recebe resposta
  ├─ Implementa /login usando password_hash
  ├─ Atualiza api-contracts.json (status: completed)
  └─ Notifica: "Login endpoint completo!"
      → notifications.jsonl: {"from":"codex-backend-api","type":"completion",...}

T=13min: subagent-backend (monitoring)
  ├─ Vê que ambos Codex completaram
  ├─ Valida outputs
  └─ Notifica Main: "Backend auth completo!"
      → notifications.jsonl: {"from":"subagent-backend","to":"main",...}

T=14min: Main (monitoring loop)
  ├─ Vê completion de backend
  ├─ Frontend já estava aguardando
  └─ Notifica frontend: "Backend pronto, pode integrar!"

T=18min: subagent-frontend completa
T=20min: Main valida tudo
T=22min: Feature completa! 🎉
```

---

## 🎯 Scripts Utilitários

### Monitor Dashboard (rodar em terminal separado)

```bash
#!/bin/bash
# monitor-dashboard.sh

watch -n 5 '
clear
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║          3-LAYER AGENT COORDINATION DASHBOARD               ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""

echo "📬 PENDING QUESTIONS (last 5):"
cat .agents/coordination/questions.jsonl | grep '"status":"waiting"' | tail -5 | jq -r '"[\(.from) → \(.to)] \(.question)" | .[0:80]' || echo "  None"
echo ""

echo "🚫 ACTIVE BLOCKERS:"
cat .agents/coordination/notifications.jsonl | grep '"type":"blocker"' | tail -3 | jq -r '"[\(.from)] \(.message)"' || echo "  None"
echo ""

echo "✅ RECENT COMPLETIONS (last 5):"
cat .agents/coordination/notifications.jsonl | grep '"type":"completion"' | tail -5 | jq -r '"[\(.from)] \(.message)" | .[0:80]' || echo "  None"
echo ""

echo "📊 AGENT STATUS:"
echo "Main Orchestrator: $(cat .agents/progress/main-orchestrator.json 2>/dev/null | jq -r '"  \(.status) - \(.phase)"' || echo '  unknown')"
echo ""
echo "Subagents:"
for f in .agents/progress/subagent-*.json 2>/dev/null; do
  [ -f "$f" ] && cat "$f" | jq -r '"  \(.agent): \(.status)"'
done || echo "  None active"
echo ""
echo "Codex Workers:"
for f in .agents/progress/codex-*.json 2>/dev/null; do
  [ -f "$f" ] && cat "$f" | jq -r '"  \(.agent): \(.status) (\(.progress // "0%"))"'
done || echo "  None active"
'
```

### Quick Ask Script

```bash
#!/bin/bash
# quick-ask.sh FROM TO "question" [priority]

FROM=$1
TO=$2
QUESTION=$3
PRIORITY=${4:-medium}

if [ -z "$FROM" ] || [ -z "$TO" ] || [ -z "$QUESTION" ]; then
  echo "Usage: $0 FROM TO \"question\" [priority]"
  exit 1
fi

.agents/ask-question.sh "$FROM" "$TO" "$QUESTION" "$PRIORITY"

echo ""
echo "Question sent! Monitor answers with:"
echo "  tail -f .agents/coordination/answers.jsonl | grep '$FROM'"
```

### Shared Context Viewer

```bash
#!/bin/bash
# view-context.sh [file]

FILE=${1:-all}

case $FILE in
  api|apis)
    cat .agents/shared-context/api-contracts.json | jq '.endpoints[] | {id,path,method,status,assigned_to}'
    ;;
  schema|schemas)
    cat .agents/shared-context/schemas.json | jq '.tables | keys'
    ;;
  decisions)
    cat .agents/coordination/decisions.jsonl | jq -s 'sort_by(.timestamp) | reverse | .[0:10]'
    ;;
  all)
    echo "=== API Contracts ==="
    $0 api
    echo ""
    echo "=== Schemas ==="
    $0 schema
    echo ""
    echo "=== Recent Decisions ==="
    $0 decisions
    ;;
  *)
    echo "Usage: $0 [api|schema|decisions|all]"
    exit 1
    ;;
esac
```

---

## 📚 Resumo Final

### Comunicação entre Camadas:

```
Main Orchestrator ↔ Subagents:
  ├─ questions.jsonl (strategic questions)
  ├─ answers.jsonl (strategic answers)
  ├─ decisions.jsonl (architectural decisions)
  └─ notifications.jsonl (important events)

Subagents ↔ Codex Workers:
  ├─ questions.jsonl (technical questions)
  ├─ answers.jsonl (technical answers)
  ├─ shared-context/*.json (specifications)
  └─ progress/*.json (status tracking)

Codex ↔ Codex (peer-to-peer):
  ├─ questions.jsonl (implementation questions)
  ├─ answers.jsonl (implementation answers)
  └─ shared-context/*.json (shared knowledge)

ALL layers read/write:
  └─ shared-context/*.json (single source of truth)
```

### Pontos Críticos:

1. ✅ **Subagents spawnam Codex com `run_in_background: true`**
2. ✅ **Codex implementa polling loop (a cada 5 min)**
3. ✅ **Todos leem shared-context antes de assumir**
4. ✅ **Todos atualizam shared-context quando criam algo**
5. ✅ **Main monitora ativamente e responde perguntas**
6. ✅ **Comunicação via JSONL (append-only)**
7. ✅ **Progress tracking em arquivos JSON separados**

### Ferramentas Essenciais:

- `.agents/ask-question.sh` - Fazer perguntas
- `.agents/answer-question.sh` - Responder perguntas
- `.agents/notify.sh` - Enviar notificações
- `monitor-dashboard.sh` - Ver status em tempo real
- `view-context.sh` - Ver shared context

---

**Criado por:** Time de GMClinicas  
**Data:** 2025-11-01  
**Versão:** 2.0 Final  
**Status:** Production Ready ✅