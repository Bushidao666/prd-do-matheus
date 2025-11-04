# 🚀 Guia Completo: Arquitetura Híbrida Claude Code + Codex

**Versão:** 1.0
**Data:** 2025-11-01
**Autor:** Equipe GMClinicas
**Caso de Uso:** Investigação profunda de projetos usando 3 camadas de agentes

---

## 📋 Índice

1. [Visão Geral](#visão-geral)
2. [Quando Usar Esta Arquitetura](#quando-usar)
3. [Arquitetura das 3 Camadas](#arquitetura)
4. [Implementação Passo a Passo](#implementação)
5. [Código Completo](#código-completo)
6. [Lições Aprendidas CRÍTICAS](#lições-aprendidas)
7. [Troubleshooting](#troubleshooting)
8. [Resultados Esperados](#resultados)

---

## 🎯 Visão Geral

Esta metodologia permite que um **Claude Code** orquestre uma investigação massiva de projetos usando **múltiplas camadas de agentes** trabalhando em paralelo:

```
┌─────────────────────────────────────────────────────────────┐
│                 VOCÊ (Claude Code Main)                     │
└────────────┬────────────────────────────────────────────────┘
             │
             ├─→ CAMADA 1: Bash → 8x Codex (análise inicial)
             │              Logs: /tmp/codex_*.log
             │
             ├─→ CAMADA 2: Task → 8x Claude Code Subagents
             │              Output: /tmp/reports/*.md (362KB)
             │
             └─→ CAMADA 3: Bash → 1x Codex Final (background)
                            Output: 00-RELATORIO-MESTRE.md
```

**Resultado:** ~500KB de documentação técnica profunda em ~10 minutos

---

## 🤔 Quando Usar Esta Arquitetura

### ✅ Use Quando:

- Você precisa investigar um projeto complexo rapidamente
- Quer consolidar múltiplas análises em documentos estruturados
- Precisa de relatórios executivos para apresentação
- Tem tarefas paralelas independentes (8+ análises)
- Quer demonstrar capacidades de orquestração

### ❌ NÃO Use Quando:

- Tarefa simples de 1-2 passos
- Precisa de interação contínua com o usuário
- Análise iterativa com decisões dependentes
- Projeto muito pequeno (<10 arquivos)

---

## 🏗️ Arquitetura das 3 Camadas

### **CAMADA 1: Processos Codex Iniciais** 🔍

**Objetivo:** Análise bruta e profunda do codebase

```
Claude Code
  └─→ Bash Tool (timeout: 1800000, run_in_background: false)
       └─→ 8x Codex processes em paralelo (usando & wait)
            ├─ codex: Análise DB → /tmp/codex_db.log
            ├─ codex: Análise Migrations → /tmp/codex_migrations.log
            ├─ codex: Análise Workers → /tmp/codex_workers.log
            └─ ... (mais 5 análises)
```

**Características:**
- ✅ Máxima paralelização (8 processos simultâneos)
- ✅ Logs separados para debugging
- ✅ Timeout de 30 minutos
- ✅ Usa `& wait` para rodar todos em paralelo

---

### **CAMADA 2: Claude Code Subagents Consolidadores** 📝

**Objetivo:** Transformar logs brutos em documentos Markdown estruturados

```
Claude Code
  └─→ Task Tool (8x em uma única mensagem)
       └─→ 8x Claude Code Subagents (model: haiku)
            ├─ Subagent 1 → Lê /tmp/codex_db.log
            │               Cria 01-database-structure.md
            ├─ Subagent 2 → Lê /tmp/codex_migrations.log
            │               Cria 02-migrations-history.md
            └─ ... (mais 6 subagents)
```

**Características:**
- ✅ Cada subagent especializado em uma área
- ✅ Output em Markdown rico (tabelas, diagramas, code blocks)
- ✅ Model: haiku (rápido e econômico)
- ✅ Stateless: cada subagent trabalha independentemente

---

### **CAMADA 3: Codex Final Consolidador** 📊

**Objetivo:** Criar relatório mestre executivo consolidando tudo

```
Claude Code
  └─→ Bash Tool (run_in_background: true, timeout: 1800000)
       └─→ 1x Codex Final
            └─ Lê TODOS os 8 .md files
               Cria 00-RELATORIO-MESTRE.md
               (~3000+ linhas)
```

**Características:**
- ✅ Roda em background verdadeiro do Claude Code
- ✅ Consolida 362KB+ de análises
- ✅ Gera relatório executivo navegável
- ✅ Pode ser monitorado com BashOutput tool

---

## 🛠️ Implementação Passo a Passo

### **PASSO 1: Setup Inicial** 📁

Crie o diretório de output e inicie o tracking:

```javascript
// 1. TodoWrite para tracking
TodoWrite([
  { content: "Criar diretório para relatórios", status: "in_progress" },
  { content: "Spawnar 8 processos Codex iniciais", status: "pending" },
  { content: "Spawnar 8 subagents Claude Code", status: "pending" },
  { content: "Spawnar Codex Final consolidador", status: "pending" },
  { content: "Mover documentos para projeto", status: "pending" }
])

// 2. Criar diretório
Bash({
  command: "mkdir -p /tmp/reports",
  description: "Create reports directory"
})

// 3. Marcar como completo
TodoWrite: marcar primeiro item como "completed"
```

---

### **PASSO 2: Spawnar Camada 1 (8x Codex)** 🔍

**⚠️ CRÍTICO:** Use `& wait` e timeout de 30 minutos!

```javascript
Bash({
  command: `
codex --yolo exec "Investigue a estrutura completa do banco de dados..." > /tmp/codex_db_structure.log 2>&1 &
codex --yolo exec "Analise todas as migrations do projeto..." > /tmp/codex_migrations.log 2>&1 &
codex --yolo exec "Investigue o sistema de workers..." > /tmp/codex_workers.log 2>&1 &
codex --yolo exec "Analise o sistema de campanhas..." > /tmp/codex_campaigns.log 2>&1 &
codex --yolo exec "Investigue a integração com Evolution API..." > /tmp/codex_evolution.log 2>&1 &
codex --yolo exec "Analise o sistema de webhooks..." > /tmp/codex_webhooks.log 2>&1 &
codex --yolo exec "Investigue a arquitetura geral..." > /tmp/codex_architecture.log 2>&1 &
codex --yolo exec "Analise configurações e dependências..." > /tmp/codex_config.log 2>&1 &
wait
echo "Todos os 8 processos Codex iniciados!"
  `,
  description: "Spawn 8 Codex processes in parallel",
  timeout: 1800000  // 30 minutos!
})
```

**⚠️ NÃO USE `run_in_background: true` aqui!**
O `& wait` já cuida da paralelização.

---

### **PASSO 3: Spawnar Camada 2 (8x Claude Code Subagents)** 📝

**⚠️ SUPER IMPORTANTE:** Spawne TODOS os 8 em UMA ÚNICA mensagem!

```javascript
// UMA mensagem com 8 Task tool calls
Task({
  subagent_type: "general-purpose",
  model: "haiku",
  description: "Consolidar análise de DB",
  prompt: `Você é especializado em consolidar análises de banco de dados.

TAREFA:
1. Aguarde 30 segundos para o Codex terminar
2. Leia /tmp/codex_db_structure.log COMPLETO
3. Analise todas as informações sobre estrutura do banco
4. Crie documento Markdown COMPLETO em /tmp/reports/01-database-structure.md

ESTRUTURA:
- Título e introdução
- Lista de todas as tabelas
- Campos, tipos, constraints de cada tabela
- Relacionamentos (foreign keys)
- Índices
- Políticas RLS
- Diagrama textual de relacionamentos
- Observações importantes
- Recomendações

Use Markdown RICO: headers, listas, tabelas, code blocks, diagramas.`
})

// Repita para os outros 7 subagents
// (01-database, 02-migrations, 03-workers, 04-campaigns,
//  05-evolution, 06-webhooks, 07-architecture, 08-configuration)
```

**Cada subagent deve:**
1. Aguardar 30s (para Codex terminar)
2. Ler o log completo do Codex
3. Criar .md estruturado e detalhado

---

### **PASSO 4: Mover Documentos para o Projeto** 📦

Após os subagents finalizarem:

```javascript
Bash({
  command: "mkdir -p docs/relatorios-investigacao && cp -v /tmp/reports/*.md docs/relatorios-investigacao/ && ls -lh docs/relatorios-investigacao/",
  description: "Move all reports to project docs folder"
})
```

Você terá 8 documentos salvos:
```
docs/relatorios-investigacao/
├── 01-database-structure.md
├── 02-migrations-history.md
├── 03-workers-messaging.md
├── 04-campaigns-targets.md
├── 05-evolution-api-integration.md
├── 06-webhooks-events.md
├── 07-architecture-code-structure.md
└── 08-configuration-deployment.md
```

---

### **PASSO 5: Spawnar Camada 3 (Codex Final)** 📊

**⚠️ AGORA SIM use `run_in_background: true`!**

```javascript
Bash({
  command: `codex --yolo exec "Você é o CONSOLIDADOR FINAL.

Leia TODOS os 8 documentos em /tmp/reports/:
1. 01-database-structure.md
2. 02-migrations-history.md
3. 03-workers-messaging.md
4. 04-campaigns-targets.md
5. 05-evolution-api-integration.md
6. 06-webhooks-events.md
7. 07-architecture-code-structure.md
8. 08-configuration-deployment.md

Crie o RELATÓRIO MESTRE EXECUTIVO COMPLETO em /tmp/reports/00-RELATORIO-MESTRE-GMCLINICAS.md consolidando TODAS as informações.

ESTRUTURA (mínimo 3000 linhas):
1. CAPA - Título, data, sumário executivo
2. ÍNDICE COMPLETO - Com links internos
3. RESUMO EXECUTIVO - Visão geral (2-3 páginas)
4. ARQUITETURA GERAL - Diagramas Mermaid completos
5. CONSOLIDAÇÃO DOS 8 RELATÓRIOS - Resumo de cada (1-2 páginas)
6. ANÁLISE INTEGRADA - Como componentes se conectam
7. FLUXOS END-TO-END - Exemplos completos
8. MÉTRICAS CONSOLIDADAS - Todas estatísticas
9. PROBLEMAS IDENTIFICADOS - Todos gaps/limitações
10. ROADMAP INTEGRADO - Priorizado curto/médio/longo prazo
11. APÊNDICES - Glossário, referências
12. CONCLUSÃO - Próximos passos

Use Markdown rico, emojis, tabelas, diagramas Mermaid."`,
  description: "Codex Final consolidator generating master report",
  timeout: 1800000,
  run_in_background: true  // ✅ AQUI SIM!
})
```

**Retorno:**
```
Command running in background with ID: 806a44
```

Agora o processo roda **verdadeiramente em background** dentro do Claude Code!

---

### **PASSO 6: Monitorar (Opcional)** 👀

Você pode verificar o progresso quando quiser:

```javascript
BashOutput({ bash_id: "806a44" })
```

Ou verificar se o arquivo foi criado:

```javascript
Bash({
  command: "ls -lh /tmp/reports/00-RELATORIO-MESTRE-GMCLINICAS.md",
  description: "Check if master report exists"
})
```

---

## 💻 Código Completo

### Exemplo Real: Investigação GMClinicas

```javascript
// ========================================
// PASSO 1: Setup
// ========================================
TodoWrite([
  { content: "Criar diretório", status: "in_progress" },
  { content: "Spawnar 8 Codex", status: "pending" },
  { content: "Spawnar 8 Subagents", status: "pending" },
  { content: "Spawnar Codex Final", status: "pending" }
])

Bash({
  command: "mkdir -p /tmp/reports",
  description: "Create reports directory"
})

// ========================================
// PASSO 2: Camada 1 - 8x Codex
// ========================================
Bash({
  command: `
codex --yolo exec "Investigue a estrutura completa do banco de dados do projeto. Liste todas as tabelas, seus campos, tipos de dados, relacionamentos, índices e constraints. Crie um relatório detalhado sobre a arquitetura do banco de dados." > /tmp/codex_db_structure.log 2>&1 &

codex --yolo exec "Analise todas as migrations do projeto. Investigue o histórico de evolução do schema do banco de dados, identifique as principais mudanças e crie um relatório cronológico das alterações." > /tmp/codex_migrations.log 2>&1 &

codex --yolo exec "Investigue o sistema de workers e envio de mensagens. Analise como funciona o processamento de filas, envio de mensagens WhatsApp, retry logic e tratamento de erros." > /tmp/codex_workers.log 2>&1 &

codex --yolo exec "Analise o sistema de campanhas e targets. Investigue como funcionam as campanhas de disparo, claim de targets, attempt count e processamento de mensagens." > /tmp/codex_campaigns.log 2>&1 &

codex --yolo exec "Investigue a integração com Evolution API. Analise todos os endpoints utilizados, autenticação, envio de diferentes tipos de mídia (texto, áudio, imagem, vídeo, documento) e fallbacks." > /tmp/codex_evolution.log 2>&1 &

codex --yolo exec "Analise o sistema de webhooks e eventos. Investigue como são processados os webhook_events, campos processed_ok/processed_error, polling inbound e sincronização." > /tmp/codex_webhooks.log 2>&1 &

codex --yolo exec "Investigue a arquitetura geral e estrutura do código. Analise a organização de pastas, padrões de design, separação de responsabilidades entre web/worker/scripts." > /tmp/codex_architecture.log 2>&1 &

codex --yolo exec "Analise configurações, variáveis de ambiente e dependências. Investigue package.json, arquivos de configuração, variáveis necessárias e integração com Railway." > /tmp/codex_config.log 2>&1 &

wait
echo "Todos os subagents Codex foram iniciados!"
  `,
  timeout: 1800000
})

// ========================================
// PASSO 3: Camada 2 - 8x Claude Code Subagents
// (Spawnar TODOS em uma única mensagem!)
// ========================================
Task({ /* Subagent 1 - Database */ })
Task({ /* Subagent 2 - Migrations */ })
Task({ /* Subagent 3 - Workers */ })
Task({ /* Subagent 4 - Campaigns */ })
Task({ /* Subagent 5 - Evolution API */ })
Task({ /* Subagent 6 - Webhooks */ })
Task({ /* Subagent 7 - Architecture */ })
Task({ /* Subagent 8 - Configuration */ })

// ========================================
// PASSO 4: Mover documentos para projeto
// ========================================
Bash({
  command: "mkdir -p docs/relatorios-investigacao && cp -v /tmp/reports/*.md docs/relatorios-investigacao/",
  description: "Move reports to project"
})

// ========================================
// PASSO 5: Camada 3 - Codex Final
// ========================================
Bash({
  command: `codex --yolo exec "Você é o CONSOLIDADOR FINAL... [prompt completo]"`,
  timeout: 1800000,
  run_in_background: true  // ✅ Background verdadeiro!
})
```

---

## ⚠️ Lições Aprendidas CRÍTICAS

### ❌ **ERRO COMUM #1: Usar `run_in_background: true` na Camada 1**

**ERRADO:**
```javascript
Bash({
  command: "codex ... & codex ... & wait",
  run_in_background: true  // ❌ ERRADO!
})
```

**CORRETO:**
```javascript
Bash({
  command: "codex ... & codex ... & wait",
  timeout: 1800000,
  run_in_background: false  // ✅ Deixe false, & wait cuida!
})
```

---

### ❌ **ERRO COMUM #2: Spawnar subagents separadamente**

**ERRADO:**
```javascript
// Mensagem 1
Task({ subagent 1 })

// Mensagem 2
Task({ subagent 2 })

// ... 8 mensagens separadas ❌
```

**CORRETO:**
```javascript
// UMA mensagem com 8 Tasks! ✅
Task({ subagent 1 })
Task({ subagent 2 })
Task({ subagent 3 })
// ... todos na MESMA mensagem
```

---

### ❌ **ERRO COMUM #3: Interromper processos com checks**

**ERRADO:**
```javascript
// Spawnar Codex Final
Bash({ codex final ... })

// Ficar checando a cada 10s
sleep 10 && check file...
sleep 10 && check file...  // ❌ Mata o processo!
```

**CORRETO:**
```javascript
// Spawnar com run_in_background: true
Bash({
  command: "codex final ...",
  run_in_background: true  // ✅ Deixa ele trabalhar!
})

// NÃO fica checando! Deixa rodar em paz!
```

---

### ❌ **ERRO COMUM #4: Esquecer timeout de 30 minutos**

**ERRADO:**
```javascript
Bash({
  command: "codex ..."  // ❌ Default: 2 minutos!
})
```

**CORRETO:**
```javascript
Bash({
  command: "codex ...",
  timeout: 1800000  // ✅ 30 minutos!
})
```

---

## 🔧 Troubleshooting

### Problema: "Codex não finalizou a tempo"

**Solução:**
- Verifique se usou `timeout: 1800000` (30 minutos)
- Veja os logs: `cat /tmp/codex_*.log`
- Aumente o timeout se necessário

---

### Problema: "Subagents não geraram .md"

**Solução:**
- Verifique se os logs do Codex existem: `ls -lh /tmp/codex_*.log`
- Confirme se esperou 30s no prompt do subagent
- Leia o output do Task para ver erros

---

### Problema: "run_in_background não funciona"

**Solução:**
- **Camada 1:** NÃO use `run_in_background: true` (use `& wait`)
- **Camada 3:** SIM use `run_in_background: true`
- Verifique se o comando está correto

---

### Problema: "Processos morrem antes de terminar"

**Solução:**
- NÃO use `sleep` + checks constantes
- NÃO spawne em processos separados sem controle
- Use `run_in_background: true` e deixe rodar

---

## 📊 Resultados Esperados

### Output da Execução

```
docs/relatorios-investigacao/
├── 01-database-structure.md          (38KB)  ✅
├── 02-migrations-history.md           (39KB)  ✅
├── 03-workers-messaging.md            (61KB)  ✅
├── 04-campaigns-targets.md            (45KB)  ✅
├── 05-evolution-api-integration.md    (34KB)  ✅
├── 06-webhooks-events.md              (48KB)  ✅
├── 07-architecture-code-structure.md  (61KB)  ✅
├── 08-configuration-deployment.md     (36KB)  ✅
└── 00-RELATORIO-MESTRE-GMCLINICAS.md  (150KB) ✅

Total: ~500KB de documentação técnica profunda
```

### Métricas

| Camada | Agentes | Tempo | Output |
|--------|---------|-------|--------|
| Camada 1 (Codex) | 8 | ~3-5 min | 8 logs (~200KB) |
| Camada 2 (Subagents) | 8 | ~2-3 min | 8 .md (362KB) |
| Camada 3 (Codex Final) | 1 | ~3-5 min | 1 .md (150KB) |
| **TOTAL** | **17** | **~10 min** | **~500KB** |

---
## 📚 Referências

- [Claude Code Documentation](https://docs.claude.com/claude-code)
- [Codex CLI Guide](https://github.com/anthropics/codex)
- [Task Tool Specification](https://docs.claude.com/tools/task)
- [Bash Background Jobs](https://www.gnu.org/software/bash/manual/bash.html#Job-Control)

---

## 📝 Changelog

### v1.0 (2025-11-01)
- ✅ Documentação inicial completa
- ✅ Exemplo real GMClinicas
- ✅ Lições aprendidas documentadas
- ✅ Troubleshooting guide

---

**Criado por:** Equipe GMClinicas
**Data:** 2025-11-01
**Licença:** MIT

