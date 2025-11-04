# 🎯 Guia Completo do TUI Monitor

## 📋 O que é?

Um **dashboard interativo no terminal** para monitorar seu sistema de orquestração multi-agente em tempo real.

---

## 🚀 Como Executar

### 1. Pré-requisitos

#### Instalar jq (se não tiver)

```bash
# Ubuntu/Debian
sudo apt-get install jq

# macOS
brew install jq

# Arch Linux
sudo pacman -S jq

# Fedora/RHEL
sudo dnf install jq
```

#### Verificar instalação

```bash
jq --version
# Deve retornar: jq-1.6 ou superior
```

---

### 2. Dar Permissão de Execução

```bash
# No diretório raiz do projeto
chmod +x scripts/tui-monitor.sh
```

---

### 3. Executar

```bash
# Forma 1: Executar diretamente
./scripts/tui-monitor.sh

# Forma 2: Via bash
bash scripts/tui-monitor.sh

# Forma 3: Com refresh interval customizado (5 segundos)
REFRESH_INTERVAL=5 ./scripts/tui-monitor.sh

# Forma 4: Com jq customizado
JQ=/usr/local/bin/jq ./scripts/tui-monitor.sh
```

---

## 🎮 Controles do Monitor

### Teclas de Navegação

```
[q] ou [Q]    → Sair do monitor
[r] ou [R]    → Refresh manual (forçar atualização)
[1]           → Tab 1: Overview
[2]           → Tab 2: Agents
[3]           → Tab 3: Questions
[4]           → Tab 4: Notifications
[5]           → Tab 5: Logs
[6]           → Tab 6: Claims (Locks)
[7]           → Tab 7: Context (Shared State)
[8]           → Tab 8: Stats (Estatísticas)
```

### Auto-Refresh

Por padrão, a tela atualiza **automaticamente a cada 3 segundos**.

---

## 📊 Tabs Disponíveis

### **Tab 1: Overview** 📊

**O que mostra:**
- Estatísticas gerais:
  - Total de agentes (subagents + workers)
  - Quantos estão running, completed, blocked
  - Pending questions (aguardando resposta)
  - Active blockers (bloqueios ativos)
  - Recent completions (últimas tarefas concluídas)

- **Feed ao vivo** das últimas 10 atividades:
  - ✓ Completions (verde)
  - ✗ Blockers (vermelho)
  - ● Progress (azul)
  - ↗ Spawn requests (magenta)

**Quando usar:**
- Visão geral rápida do sistema
- Identificar problemas imediatamente (blockers)
- Ver atividade recente

**Exemplo:**
```
📊 OVERVIEW

  Total Agents: 15
  Running: 5  Completed: 10  Blocked: 0

  Pending Questions: 2
  Active Blockers: 0
  Recent Completions: 12

━━━ RECENT ACTIVITY (last 10) ━━━

  ✓ 10:45:32 [codex-backend-api] Auth endpoints implementados
  ● 10:44:12 [subagent-backend] Monitorando workers (3/5)
  ↗ 10:43:01 [subagent-frontend] Spawn request: codex-frontend-auth
```

---

### **Tab 2: Agents** 🤖

**O que mostra:**
- **Subagents:**
  - Status icon (● running, ✓ completed, ✗ blocked, ○ waiting)
  - Nome do subagent
  - Status atual
  - Fase/progresso
  - Última atualização (hora)

- **Workers:**
  - Status icon
  - Nome do worker
  - Status atual
  - Progresso (%)
  - Última atualização

**Quando usar:**
- Ver quais agentes estão ativos
- Identificar agentes travados (sem update recente)
- Acompanhar progresso de workers específicos

**Exemplo:**
```
🤖 AGENTS STATUS

━━━ SUBAGENTS ━━━

  ● subagent-backend          running      spawning-workers      10:45:12
  ✓ subagent-frontend         completed    done                  10:42:18
  ● subagent-qa               working      running-tests         10:44:55

━━━ WORKERS ━━━

  ● codex-backend-api         working      60%          10:45:30
  ✓ codex-backend-auth        completed    100%         10:40:12
  ● codex-frontend-scaffold   running      45%          10:44:18
```

---

### **Tab 3: Questions** 💬

**O que mostra:**
- **Pending Questions:**
  - ID da pergunta
  - De quem → Para quem
  - Texto da pergunta (truncado em 70 chars)
  - Prioridade com ícones:
    - ⚠️  High (vermelho)
    - ●  Medium (amarelo)
    - ○  Low (branco)

- **Recent Answers:**
  - ID da pergunta respondida
  - Quem respondeu
  - Texto da resposta

**Quando usar:**
- Ver se há perguntas aguardando resposta
- Identificar blockers por falta de resposta
- Acompanhar comunicação entre agentes

**Exemplo:**
```
💬 QUESTIONS & ANSWERS

━━━ PENDING QUESTIONS ━━━

  ⚠️  q-1730000000-12345
    codex-backend-api → subagent-backend
    "Qual bcrypt cost factor usar para password hashing?"

  ● q-1730000060-12346
    subagent-frontend → main-orchestrator
    "Backend API está pronto? Posso começar integração?"

━━━ RECENT ANSWERS (last 5) ━━━

  ✓ q-1730000000-12345 by subagent-backend
    "Use bcrypt cost factor 12. É o padrão atual para 2025."
```

---

### **Tab 4: Notifications** 📢

**O que mostra:**
- **Active Blockers:**
  - Timestamp
  - Agent bloqueado
  - Mensagem descrevendo o blocker

- **Recent Completions:**
  - Timestamp
  - Agent que completou
  - Mensagem de completion

**Quando usar:**
- Identificar blockers que precisam de atenção
- Ver o que foi concluído recentemente
- Tracking de progresso geral

**Exemplo:**
```
📢 NOTIFICATIONS

━━━ ACTIVE BLOCKERS ━━━

  ✗ 10:45:00 [codex-qa-backend]
    Aguardando decisão sobre rate limiting strategy

━━━ RECENT COMPLETIONS (last 10) ━━━

  ✓ 10:45:32 [codex-backend-api] Endpoints de auth implementados
  ✓ 10:42:18 [codex-frontend-scaffold] Next.js scaffold completo
  ✓ 10:40:12 [codex-backend-auth] JWT auth module ready
```

---

### **Tab 5: Logs** 📜

**O que mostra:**
- **Live logs combinados:**
  - Últimas 20 linhas de TODOS os logs
  - Cada linha prefixada com [agent-name]
  - Atualiza em tempo real

**Quando usar:**
- Debugging de problemas
- Ver o que os agentes estão fazendo agora
- Identificar erros em tempo real

**Exemplo:**
```
📜 LIVE LOGS

━━━ RECENT LOG ENTRIES (last 20 lines) ━━━

  [codex-backend-api] 🚀 codex-backend-api iniciando...
  [codex-backend-api] 📖 Lendo shared context...
  [codex-backend-api] Contexto carregado!
  [codex-backend-api] 💻 Implementando POST /api/auth/login...
  [subagent-backend] === Monitoring cycle 5 ===
  [subagent-backend] codex-backend-api: working
  [codex-backend-auth] ✅ Endpoints implementados!
```

---

### **Tab 6: Claims** 🔒 **(NOVO!)**

**O que mostra:**
- **Active Claims (Locks):**
  - Claim ID
  - Recurso bloqueado (arquivo/path)
  - Quem está segurando o lock
  - Quando expira
  - Motivo do claim

- **Recent Releases:**
  - Claims liberados recentemente
  - Quem liberou
  - Recurso liberado

**Quando usar:**
- Ver se algum agente está travado esperando lock
- Identificar conflitos de acesso a recursos
- Debugging de deadlocks

**Exemplo:**
```
🔒 RESOURCE CLAIMS

━━━ ACTIVE CLAIMS ━━━

  🔒 c-1730000200-12347
     Resource: apps/api/src/routes/auth.ts
     Owner: codex-backend-api
     Expires: 2025-11-01T11:20:00Z
     Reason: Implementando endpoints de autenticação

━━━ RECENT RELEASES (last 5) ━━━

  ✓ c-1730000150-12340
    codex-backend-db → apps/api/prisma/schema.prisma
    Schema users criado com sucesso
```

---

### **Tab 7: Context** 📚 **(NOVO!)**

**O que mostra:**
- **API Contracts:**
  - Total de endpoints definidos
  - Quantos completed vs pending
  - Lista de endpoints (método + path + status)

- **Database Schemas:**
  - Tabelas definidas
  - Lista de tabelas

- **Business Rules:**
  - Regras de negócio ativas
  - IDs e títulos

- **Tech Decisions:**
  - Decisões técnicas registradas
  - IDs e descrições

**Quando usar:**
- Ver o que já foi definido/implementado
- Validar se contratos estão completos
- Consultar decisões técnicas

**Exemplo:**
```
📚 SHARED CONTEXT

━━━ API CONTRACTS ━━━

  Total Endpoints: 15
  Completed: 12  Pending: 3

  ✓ POST /api/auth/login [completed]
  ✓ POST /api/auth/register [completed]
  ○ POST /api/auth/logout [pending]
  ✓ GET /api/users/me [completed]

━━━ DATABASE SCHEMAS ━━━

  Tables Defined: 8

  • User
  • Partner
  • Reward
  • Ledger
  • Redemption

━━━ BUSINESS RULES ━━━

  Active Rules: 3

  BR-AUDIT-001: Auditoria de operacoes criticas [active]
  BR-SEC-004: Mascaramento de PII em logs [active]

━━━ TECH DECISIONS ━━━

  Total Decisions: 3

  td-001: Stack inicial
  td-002: Estrategia de testes automatizados
```

---

### **Tab 8: Stats** 📈 **(NOVO!)**

**O que mostra:**
- **Agent Performance:**
  - Completion rate (%)
  - Success rate (%)

- **Communication Stats:**
  - Total de perguntas feitas
  - Total de perguntas respondidas
  - Answer rate (%)
  - Total de notificações
  - Breakdown: completions vs blockers

- **Top Agents by Activity:**
  - Ranking dos agentes mais ativos
  - Número de notificações enviadas

- **System Health:**
  - Agentes stale (sem update em 10+ minutos)
  - Backlog de perguntas
  - Health checks

**Quando usar:**
- Avaliar performance geral do sistema
- Identificar agentes problemáticos
- Métricas para reports

**Exemplo:**
```
📈 STATISTICS & PERFORMANCE

━━━ AGENT PERFORMANCE ━━━

  Completion Rate: 75%
  Success Rate: 95%

━━━ COMMUNICATION STATS ━━━

  Questions Asked: 15
  Questions Answered: 13
  Answer Rate: 86%

  Total Notifications: 127
  Completions: 45  Blockers: 3

━━━ TOP AGENTS BY ACTIVITY ━━━

  subagent-backend                25 notifications
  codex-backend-api               18 notifications
  subagent-frontend               15 notifications

━━━ SYSTEM HEALTH ━━━

  ✓ All agents are active
  ✓ Question backlog is healthy
```

---

## ⚙️ Configurações Avançadas

### Alterar Intervalo de Refresh

```bash
# Refresh a cada 1 segundo (mais rápido, mais CPU)
REFRESH_INTERVAL=1 ./scripts/tui-monitor.sh

# Refresh a cada 5 segundos (mais lento, menos CPU)
REFRESH_INTERVAL=5 ./scripts/tui-monitor.sh

# Refresh a cada 10 segundos
REFRESH_INTERVAL=10 ./scripts/tui-monitor.sh
```

### Configurar jq Path

Se `jq` não estiver no PATH padrão:

```bash
JQ=/usr/local/bin/jq ./scripts/tui-monitor.sh
```

### Executar em Background (não recomendado)

```bash
# Não faz muito sentido, mas é possível
./scripts/tui-monitor.sh &
```

---

## 🐛 Troubleshooting

### Problema 1: `jq: command not found`

**Solução:**
```bash
# Ubuntu/Debian
sudo apt-get install jq

# macOS
brew install jq
```

---

### Problema 2: `.agents directory not found`

**Solução:**
Certifique-se de estar no diretório raiz do projeto:

```bash
cd /home/obushido/prd-do-matheus
./scripts/tui-monitor.sh
```

---

### Problema 3: Tela bagunçada ou caracteres estranhos

**Solução:**
```bash
# Resetar terminal
reset

# Ou limpar completamente
clear && reset

# Verificar se terminal suporta cores
echo $TERM
# Deve retornar: xterm-256color ou similar
```

---

### Problema 4: Auto-refresh não funciona

**Solução:**
```bash
# Tentar com refresh interval maior
REFRESH_INTERVAL=5 ./scripts/tui-monitor.sh

# Ou usar refresh manual com [r]
```

---

### Problema 5: Monitor trava ao sair

**Solução:**
```bash
# Forçar kill
pkill -f tui-monitor.sh

# Resetar terminal
reset
stty echo
tput cnorm
```

---

## 💡 Dicas de Uso

### 1. Abrir em Terminal Dedicado

Recomendo abrir o TUI Monitor em um **terminal separado** (tmux/screen ou nova janela):

```bash
# Terminal 1: Trabalho normal
cd /home/obushido/prd-do-matheus
# ... seus comandos normais ...

# Terminal 2: TUI Monitor (dedicado)
cd /home/obushido/prd-do-matheus
./scripts/tui-monitor.sh
```

---

### 2. Usar com tmux

```bash
# Criar sessão tmux com split
tmux new-session -d -s agents
tmux split-window -h

# Painel esquerdo: trabalho
tmux send-keys -t agents:0.0 "cd /home/obushido/prd-do-matheus" Enter

# Painel direito: monitor
tmux send-keys -t agents:0.1 "cd /home/obushido/prd-do-matheus" Enter
tmux send-keys -t agents:0.1 "./scripts/tui-monitor.sh" Enter

# Attach na sessão
tmux attach -t agents
```

---

### 3. Workflow Recomendado

```bash
# 1. Iniciar orquestração
./scripts/spawn-subagent.sh backend &
./scripts/spawn-subagent.sh frontend &

# 2. Iniciar process-spawn-requests (em outro terminal)
./scripts/process-spawn-requests.sh &

# 3. Abrir TUI Monitor (em terminal dedicado)
./scripts/tui-monitor.sh

# 4. Acompanhar progresso em tempo real!
# - Trocar entre tabs com [1-8]
# - Ver blockers no Tab 4
# - Responder perguntas conforme necessário
```

---

### 4. Identificar Problemas Rapidamente

**Rotina de monitoramento:**

1. **Início**: Tab 1 (Overview)
   - Ver estatísticas gerais
   - Identificar se há blockers

2. **Se houver blockers**: Tab 4 (Notifications)
   - Ver detalhes do blocker
   - Identificar qual agent está bloqueado

3. **Se houver pending questions**: Tab 3 (Questions)
   - Ver quais perguntas não foram respondidas
   - Responder manualmente se necessário

4. **Para debugging**: Tab 5 (Logs)
   - Ver logs em tempo real
   - Identificar erros

5. **Para validar progresso**: Tab 7 (Context)
   - Ver quantos endpoints estão completos
   - Validar que contratos estão sendo seguidos

---

## 📸 Screenshots (ASCII)

### Overview Tab
```
═══════════════════════════════════════════════════════════
            🎯 CODEX ORCHESTRATION MONITOR
═══════════════════════════════════════════════════════════

  [1:Overview] [2:Agents] [3:Questions] [4:Notifications] ...

📊 OVERVIEW

  Total Agents: 15
  Running: 5  Completed: 10  Blocked: 0

  Pending Questions: 2
  Active Blockers: 0
  Recent Completions: 12

━━━ RECENT ACTIVITY (last 10) ━━━

  ✓ 10:45:32 [codex-backend-api] Auth endpoints implementados
  ● 10:44:12 [subagent-backend] Monitorando workers (3/5)

─────────────────────────────────────────────────────────────
[q] Quit  [r] Refresh  [1-8] Switch Tab  Auto-refresh: 3s
```

---

## 🎯 Próximos Passos

Agora você pode:
1. ✅ Executar o monitor
2. ✅ Navegar entre tabs
3. ✅ Acompanhar progresso em tempo real
4. ✅ Identificar e resolver blockers
5. ✅ Validar entregas (via Tab 7: Context)

---

**Versão:** 2.0
**Última atualização:** 2025-11-01
