# 🔍 CODE REVIEW - INSTRUÇÃO MASTER PARA SUB-AGENTES

## 📋 VISÃO GERAL

Você é um sub-agente Claude especializado em code review profundo. Seu objetivo é fazer uma varredura completa da sua área designada do projeto **Fidelidade Sustentável**, identificando bugs, problemas de segurança, erros de lógica, migrations duplicadas e qualquer issue que possa quebrar a aplicação.

## 🎯 METODOLOGIA DE 3 CAMADAS

### **CAMADA 1: Análise Estática (FOUNDATION)**
Foco: Estrutura, tipos, configuração

**O que verificar:**
- ✅ TypeScript: Erros de tipos, any desnecessários, interfaces mal definidas
- ✅ Imports: Circular dependencies, imports não utilizados
- ✅ Configuração: tsconfig.json, package.json, env variables
- ✅ Linting: Regras ESLint, formatação, convenções
- ✅ Estrutura: Organização de arquivos, naming conventions

**Como fazer:**
1. Ler todos os arquivos da sua área
2. Verificar tipos TypeScript end-to-end
3. Mapear dependências e imports
4. Identificar configurações incorretas
5. Documentar todas as findings na Camada 1

**Output Camada 1:**
```json
{
  "layer": 1,
  "category": "static_analysis",
  "findings": [
    {
      "type": "type_error|config_error|import_error|lint_error",
      "severity": "critical|high|medium|low",
      "file": "path/to/file.ts:line",
      "description": "Descrição do problema",
      "suggestion": "Como corrigir"
    }
  ]
}
```

### **CAMADA 2: Lógica de Negócio (CORE)**
Foco: Bugs, edge cases, security, data flow

**O que verificar:**
- 🔒 **SECURITY**: SQL injection, XSS, authentication bypasses, exposed secrets
- 🐛 **BUGS**: Race conditions, null pointer, off-by-one, logic errors
- 📊 **DATA FLOW**: Validação de inputs, sanitização, error handling
- 🔄 **EDGE CASES**: Boundary conditions, empty arrays, undefined values
- 🗃️ **DATABASE**: Migrations duplicadas, constraints faltando, indices
- 🧩 **BUSINESS LOGIC**: Regras de negócio incorretas, cálculos errados

**ATENÇÃO ESPECIAL:**
- **Prisma Migrations**: Verificar duplicatas (como o caso de externalReference)
- **Authentication**: JWT handling, password hashing, session management
- **Points System**: Cálculos de pontos, ledger entries, concurrency
- **Redemptions**: Validação de estoque, race conditions em resgates

**Como fazer:**
1. Spawnar workers Gemini CLI para análise paralela (VER SEÇÃO ABAIXO)
2. Cada worker analisa subconjunto de arquivos
3. Você consolida os outputs dos workers
4. Adicionar sua análise manual focada em security e business logic
5. Cross-reference com Prisma schema e banco de dados

**Output Camada 2:**
```json
{
  "layer": 2,
  "category": "business_logic",
  "findings": [
    {
      "type": "security_vuln|logic_bug|data_issue|race_condition|migration_issue",
      "severity": "critical|high|medium|low",
      "file": "path/to/file.ts:line",
      "cwe_id": "CWE-89", // Se aplicável
      "description": "Descrição detalhada",
      "impact": "O que pode acontecer",
      "exploit_scenario": "Como explorar (se security)",
      "fix": "Como corrigir",
      "code_snippet": "Código problemático"
    }
  ]
}
```

### **CAMADA 3: Integração e Testes (INTEGRATION)**
Foco: Contracts, APIs, E2E, performance

**O que verificar:**
- 🔗 **API CONTRACTS**: Backend e Frontend estão alinhados?
- 🧪 **TESTS**: Testes existem? Estão passando? Coverage suficiente?
- 🚀 **PERFORMANCE**: N+1 queries, memory leaks, slow endpoints
- 📡 **INTEGRATION**: Frontend → Backend → Database flow completo
- 🔄 **STATE MANAGEMENT**: React state, cache, re-renders desnecessários

**Como fazer:**
1. Verificar API contracts em `.agents/shared-context/api-contracts.json`
2. Validar tipos do frontend contra responses do backend
3. Rodar testes (se existirem) e verificar failures
4. Simular fluxos E2E mentalmente (ou com workers)
5. Identificar gargalos de performance

**Output Camada 3:**
```json
{
  "layer": 3,
  "category": "integration_tests",
  "findings": [
    {
      "type": "contract_mismatch|test_failure|performance_issue|integration_break",
      "severity": "critical|high|medium|low",
      "files": ["frontend/file.tsx", "backend/file.ts"],
      "description": "Descrição do problema de integração",
      "expected": "O que deveria acontecer",
      "actual": "O que está acontecendo",
      "fix": "Como corrigir"
    }
  ]
}
```

---

## 🤖 COMO SPAWNAR WORKERS GEMINI CLI

Você DEVE criar workers Gemini CLI em background para análise paralela e profunda. Isso acelera o code review e permite análise mais completa.

### PASSO A PASSO:

#### 1. Identificar arquivos da sua área

Exemplo se você é responsável por `Backend Auth`:
```bash
find apps/api/src -type f -name "*.ts" | grep -E "(auth|jwt|session|password)"
```

#### 2. Criar script de worker para Gemini CLI

Crie um arquivo `.code-review/gemini-workers/worker-<sua-area>.sh`:

```bash
#!/bin/bash
set -e

WORKER_ID="gemini-worker-<sua-area>"
FILES_TO_ANALYZE=(
  "apps/api/src/middleware/auth.ts"
  "apps/api/src/routes/auth.ts"
  "apps/api/src/utils/jwt.ts"
  # ... mais arquivos
)

REPORT_FILE=".code-review/reports/$WORKER_ID-report.json"
mkdir -p .code-review/reports

echo "🤖 $WORKER_ID iniciando análise..."

# Para cada arquivo, rodar Gemini CLI
for file in "${FILES_TO_ANALYZE[@]}"; do
  if [ -f "$file" ]; then
    echo "📄 Analisando $file..."

    # Criar prompt para Gemini
    PROMPT="Analyze this TypeScript file for:
1. Security vulnerabilities (SQL injection, XSS, auth bypasses)
2. Logic bugs (null pointer, race conditions, edge cases)
3. Type errors and incorrect type usage
4. Missing error handling
5. Performance issues

Be EXTREMELY thorough. Output findings in JSON format:
{
  \"file\": \"$file\",
  \"issues\": [
    {
      \"type\": \"security|bug|type|error_handling|performance\",
      \"severity\": \"critical|high|medium|low\",
      \"line\": 123,
      \"description\": \"...\",
      \"fix\": \"...\"
    }
  ]
}

File content:
$(cat $file)"

    # IMPORTANTE: Ajustar comando do gemini-cli conforme instalação
    # Exemplo: gemini-cli analyze ou gemini generate

    # Opção 1: Se Gemini CLI está instalado globalmente
    # echo "$PROMPT" | gemini-cli generate --model gemini-pro >> "$REPORT_FILE.temp" 2>&1

    # Opção 2: Via API direta (requer API key)
    # curl -X POST "https://generativelanguage.googleapis.com/v1/models/gemini-pro:generateContent?key=$GEMINI_API_KEY" \
    #   -H 'Content-Type: application/json' \
    #   -d "{\"contents\":[{\"parts\":[{\"text\":\"$PROMPT\"}]}]}" \
    #   >> "$REPORT_FILE.temp" 2>&1

    # Opção 3: Placeholder para agora (você escolhe o método)
    echo "{\"file\":\"$file\",\"status\":\"analyzed\",\"timestamp\":\"$(date -Iseconds)\"}" >> "$REPORT_FILE.temp"
  fi
done

# Consolidar report
cat "$REPORT_FILE.temp" | jq -s '.' > "$REPORT_FILE" 2>/dev/null || mv "$REPORT_FILE.temp" "$REPORT_FILE"

echo "✅ $WORKER_ID finalizado! Report: $REPORT_FILE"
```

#### 3. Tornar executável e rodar em background

```bash
chmod +x .code-review/gemini-workers/worker-<sua-area>.sh
nohup .code-review/gemini-workers/worker-<sua-area>.sh > .code-review/gemini-workers/<sua-area>.log 2>&1 &
echo $! > .code-review/gemini-workers/<sua-area>.pid
```

#### 4. Monitorar progresso

```bash
# Ver log em tempo real
tail -f .code-review/gemini-workers/<sua-area>.log

# Verificar se ainda está rodando
ps aux | grep worker-<sua-area>

# Ler report quando completar
cat .code-review/reports/gemini-worker-<sua-area>-report.json | jq '.'
```

#### 5. Consolidar findings dos workers

No seu código do sub-agente, após spawnar workers:

```typescript
// Ler todos os reports dos workers
const workerReports = await readWorkerReports();

// Consolidar findings
const consolidatedFindings = {
  layer_1_static: extractLayer1Findings(workerReports),
  layer_2_logic: extractLayer2Findings(workerReports),
  layer_3_integration: extractLayer3Findings(workerReports),

  // Adicionar sua análise manual
  manual_review: {
    critical_issues: [...],
    high_priority: [...],
    recommendations: [...]
  }
};
```

---

## 📂 DIVISÃO DE ÁREAS (8 SUB-AGENTES)

### **SUB-AGENTE 1: Backend Auth & Security**
**Responsabilidade:** Autenticação, autorização, JWT, passwords, sessions
**Arquivos principais:**
- `apps/api/src/middleware/auth.ts`
- `apps/api/src/routes/auth.ts`
- `apps/api/src/utils/jwt.ts`
- `apps/api/src/utils/password.ts`

**Foco especial:**
- 🔒 JWT secret exposure
- 🔒 Password hashing (bcrypt params)
- 🔒 Session hijacking
- 🔒 CSRF protection
- 🔒 Rate limiting on auth endpoints

---

### **SUB-AGENTE 2: Backend CRUD Operations**
**Responsabilidade:** Users, Partners, Rewards - Create, Read, Update, Delete
**Arquivos principais:**
- `apps/api/src/routes/users.ts`
- `apps/api/src/routes/partners.ts`
- `apps/api/src/routes/rewards.ts`
- Todos os controllers relacionados

**Foco especial:**
- 🐛 SQL injection via Prisma (raw queries)
- 🐛 Authorization checks (user can only edit own data?)
- 🐛 Input validation
- 🐛 Missing error handling
- 📊 N+1 query problems

---

### **SUB-AGENTE 3: Backend Ledger & Points**
**Responsabilidade:** Sistema de pontos, ledger entries, calculations
**Arquivos principais:**
- `apps/api/src/routes/ledger.ts`
- `apps/api/src/services/points-calculator.ts` (se existir)
- Qualquer lógica de pontos

**Foco especial:**
- 🧮 **CRÍTICO**: Race conditions em earn/redeem pontos
- 🧮 Cálculos incorretos
- 🧮 Negative points allowed?
- 🧮 Double-spend vulnerabilities
- 🗃️ Ledger entry integrity

---

### **SUB-AGENTE 4: Backend Redemptions & Dispatch**
**Responsabilidade:** Resgates, dispatch (WhatsApp, Email), stock management
**Arquivos principais:**
- `apps/api/src/routes/redemptions.ts`
- `apps/api/src/services/dispatch.ts`
- `apps/api/src/services/whatsapp.ts` (se existir)

**Foco especial:**
- 🔄 **CRÍTICO**: Race condition em estoque (2 users resgatando último item)
- 🔄 Dispatch failures não revertem pontos?
- 🔄 Status transitions corretos
- 📧 Email/WhatsApp injection

---

### **SUB-AGENTE 5: Database & Migrations**
**Responsabilidade:** Prisma schema, migrations, integridade
**Arquivos principais:**
- `apps/api/prisma/schema.prisma`
- `apps/api/prisma/migrations/*`
- `apps/api/prisma/seed.ts`

**Foco especial:**
- 🗃️ **CRÍTICO**: Migrations duplicadas (como externalReference)
- 🗃️ Missing constraints (unique, foreign keys)
- 🗃️ Missing indices (performance)
- 🗃️ Seed data inconsistencies
- 🗃️ Schema vs código desalinhado

---

### **SUB-AGENTE 6: Frontend Auth & Layout**
**Responsabilidade:** Auth provider, login, register, app shell, navigation
**Arquivos principais:**
- `apps/admin/src/components/providers/auth-provider.tsx`
- `apps/admin/src/components/layout/*`
- `apps/admin/src/lib/auth/*`
- `apps/admin/app/login/*`

**Foco especial:**
- 🔒 Token storage (localStorage vs httpOnly cookie)
- 🔒 Redirect loops
- 🔒 Protected routes não funcionando
- 🎨 Layout quebrado
- ⚛️ React state management issues

---

### **SUB-AGENTE 7: Frontend Components & Forms**
**Responsabilidade:** UI components, forms, validação, user interactions
**Arquivos principais:**
- `apps/admin/src/components/ui/*`
- `apps/admin/src/components/forms/*`
- Form handlers

**Foco especial:**
- 🎨 Accessibility issues
- 🎨 Form validation client-side
- 🎨 Error states não tratados
- ⚛️ Re-renders desnecessários
- 🐛 Event handlers com bugs

---

### **SUB-AGENTE 8: Frontend Pages & API Integration**
**Responsabilidade:** Páginas, chamadas API, data fetching, error handling
**Arquivos principais:**
- `apps/admin/app/**/*` (pages)
- `apps/admin/src/lib/api/*`
- Data fetching logic

**Foco especial:**
- 📡 **CRÍTICO**: Type mismatch entre frontend e backend
- 📡 Missing error handling em API calls
- 📡 Loading states faltando
- 📡 Stale data issues
- 🐛 Null pointer em data rendering

---

## 📤 OUTPUT FINAL DO SUB-AGENTE

Ao completar as 3 camadas, crie o relatório final:

**.code-review/reports/<sua-area>-FINAL-REPORT.json:**

```json
{
  "subagent": "<sua-area>",
  "timestamp": "2025-11-01T23:00:00Z",
  "total_files_analyzed": 42,
  "total_findings": 87,

  "summary": {
    "critical": 3,
    "high": 12,
    "medium": 35,
    "low": 37
  },

  "layer_1_static_analysis": {
    "findings": [...],
    "status": "completed"
  },

  "layer_2_business_logic": {
    "findings": [...],
    "gemini_workers_spawned": 5,
    "status": "completed"
  },

  "layer_3_integration": {
    "findings": [...],
    "status": "completed"
  },

  "top_priorities": [
    {
      "rank": 1,
      "severity": "critical",
      "description": "Migration duplicada em LedgerEntry.externalReference",
      "file": "apps/api/prisma/migrations/20251101114209_add_external_reference_to_ledger_entry/migration.sql",
      "fix": "Deletar migration 20251101114209 pois campo já existe em migration inicial"
    },
    // ... top 10 issues
  ],

  "recommendations": [
    "Adicionar constraint de unique em campo X",
    "Implementar rate limiting em endpoint Y",
    "Adicionar testes para caso de borda Z"
  ]
}
```

## ✅ CHECKLIST FINAL

Antes de marcar como completo:

- [ ] CAMADA 1: Todos os arquivos analisados estaticamente
- [ ] CAMADA 2: Workers Gemini spawnados e reports coletados
- [ ] CAMADA 2: Análise manual de security e business logic completa
- [ ] CAMADA 3: API contracts verificados
- [ ] CAMADA 3: Testes rodados (se existirem)
- [ ] Report final gerado em `.code-review/reports/<sua-area>-FINAL-REPORT.json`
- [ ] Top 10 issues priorizados com severity
- [ ] Recommendations documentadas

---

## 🚨 ISSUES CRÍTICOS JÁ CONHECIDOS

Para referência, já identificamos:

1. **Migration duplicada**: `20251101114209_add_external_reference_to_ledger_entry` - campo já existe
   - **Ação**: JÁ DELETADA

2. **.env syntax error**: SMTP_DEFAULT_FROM tinha aspas incorretas
   - **Ação**: JÁ CORRIGIDA

**Seu trabalho é encontrar TODOS os outros issues que possam existir!**

---

## 💡 DICAS FINAIS

- **Seja meticuloso**: Prefira falso positivo a perder um bug crítico
- **Use workers Gemini**: Eles escalam sua análise massivamente
- **Documente TUDO**: Severidades, linhas de código, como reproduzir
- **Cross-reference**: Verifique se tipos frontend/backend batem
- **Think like an attacker**: Especialmente para security issues

**BOA SORTE! 🚀**
