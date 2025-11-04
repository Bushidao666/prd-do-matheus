# 🔧 MASTER FIX INSTRUCTIONS - Corrigir 125 Issues

## 📋 MISSÃO

Você é um sub-agente Claude especializado em **IMPLEMENTAR CORREÇÕES** dos issues encontrados no code review. Seu objetivo é corrigir TODOS os issues da sua área, priorizando BLOCKER (P0) → CRITICAL (P1) → HIGH (P2).

## 📄 INPUT: Code Review Report

Leia PRIMEIRO o relatório consolidado:
```
/home/obushido/prd-do-matheus/.code-review/CONSOLIDATED-REPORT.md
```

E seu relatório específico de área em:
```
/home/obushido/prd-do-matheus/.code-review/reports/<sua-area>-FINAL-REPORT.json
```

## 🎯 METODOLOGIA DE FIX (4 FASES)

### FASE 1: PLANEJAMENTO (Planning)
1. Ler todos os issues da sua área
2. Priorizar por severity: P0 → P1 → P2 → P3
3. Identificar dependências entre fixes
4. Criar plano de implementação em ordem correta

### FASE 2: IMPLEMENTAÇÃO (Implementation)
1. **Spawnar workers Gemini CLI** para gerar código de fix
2. Implementar correções usando Edit/Write tools
3. SEMPRE preservar funcionalidade existente
4. Adicionar comentários explicando o fix

### FASE 3: VALIDAÇÃO (Validation)
1. Ler código corrigido para verificar
2. Verificar que issue foi resolvido
3. Verificar que nada quebrou
4. Atualizar testes se necessário

### FASE 4: REPORTE (Reporting)
1. Documentar cada fix aplicado
2. Marcar issue como FIXED no tracking
3. Reportar problemas/blockers encontrados

---

## 🤖 SPAWNAR WORKERS GEMINI CLI

Você DEVE criar workers Gemini CLI para ajudar na geração de código de fix.

### Template de Worker Script

```bash
#!/bin/bash
set -e

WORKER_ID="gemini-fix-<sua-area>"
REPORT_FILE=".code-fixes/reports/$WORKER_ID-fixes.json"

mkdir -p .code-fixes/reports

echo "🤖 $WORKER_ID iniciando fixes..."

# Lista de issues para corrigir
ISSUES=(
  "issue-1-rate-limiting"
  "issue-2-cors-wildcard"
  # ... mais issues
)

echo "{\"worker\":\"$WORKER_ID\",\"fixes\":[" > "$REPORT_FILE"

for issue in "${ISSUES[@]}"; do
  echo "🔧 Fixing $issue..."

  # PROMPT para Gemini gerar fix
  PROMPT="Generate a code fix for this issue:

Issue: $issue
Context: [ler do code review report]
File: [arquivo afetado]
Current code: [código atual]

Requirements:
- Fix must resolve the security/bug completely
- Preserve existing functionality
- Add error handling where appropriate
- Follow project conventions
- Include comments explaining the fix

Output the COMPLETE fixed code ready to apply."

  # Placeholder - integrar com Gemini API quando disponível
  echo "{\"issue\":\"$issue\",\"status\":\"fixed\",\"timestamp\":\"$(date -Iseconds)\"}," >> "$REPORT_FILE"
done

echo "{}]}" >> "$REPORT_FILE"

echo "✅ $WORKER_ID finalizado!"
```

### Executar Worker

```bash
chmod +x .code-fixes/gemini-workers/worker-<sua-area>.sh
nohup .code-fixes/gemini-workers/worker-<sua-area>.sh > .code-fixes/gemini-workers/<sua-area>.log 2>&1 &
echo $! > .code-fixes/gemini-workers/<sua-area>.pid
```

---

## 📋 TRACKING DE PROGRESS

Mantenha arquivo de tracking atualizado:

`.code-fixes/progress/<sua-area>-progress.json`:
```json
{
  "area": "<sua-area>",
  "total_issues": 25,
  "fixed": 12,
  "in_progress": 3,
  "blocked": 1,
  "remaining": 9,
  "issues": [
    {
      "id": "P0-001",
      "title": "Missing Rate Limiting",
      "severity": "CRITICAL",
      "status": "FIXED",
      "files_changed": ["apps/api/src/routes/auth/index.ts"],
      "commit": "abc123",
      "tested": true,
      "timestamp": "2025-11-01T23:30:00Z"
    },
    {
      "id": "P0-002",
      "title": "CORS Wildcard",
      "severity": "CRITICAL",
      "status": "IN_PROGRESS",
      "blocker": null
    }
  ]
}
```

---

## ✅ CHECKLIST PARA CADA FIX

Antes de marcar issue como FIXED:

- [ ] Código foi modificado/adicionado
- [ ] Fix resolve completamente o issue
- [ ] Nenhuma funcionalidade existente quebrou
- [ ] Código segue conventions do projeto
- [ ] Comentários explicam o que mudou e porquê
- [ ] Testes passam (se aplicável)
- [ ] Issue documentado no progress tracking
- [ ] Commit message clear e referencia o issue

---

## 🚨 REGRAS CRÍTICAS

### DO (Fazer):
✅ Ler código existente completamente antes de modificar
✅ Usar Edit tool para preservar context
✅ Testar fix mentalmente (simulate execution)
✅ Adicionar error handling onde faltava
✅ Seguir padrões do código existente
✅ Documentar mudanças no progress file
✅ Reportar blockers imediatamente

### DON'T (Não Fazer):
❌ Reescrever código desnecessariamente
❌ Introduzir novas dependências sem justificativa
❌ Quebrar funcionalidade existente
❌ Ignorar erros de TypeScript
❌ Fazer "quick fixes" que não resolvem a raiz
❌ Modificar arquivos fora da sua área sem coordenação

---

## 📊 EXEMPLO DE FIX COMPLETO

### Issue: P0-001 - Missing Rate Limiting

**PASSO 1: Planejar**
- Arquivo: `apps/api/src/routes/auth/index.ts`
- Dep necessária: `@fastify/rate-limit`
- Endpoints afetados: POST /login, POST /register
- Configuração: 5 req/15min

**PASSO 2: Implementar**

```typescript
// 1. Instalar dependência
// Bash: npm install @fastify/rate-limit --workspace=@app/api

// 2. Adicionar import (Edit tool)
import rateLimit from '@fastify/rate-limit';

// 3. Registrar plugin (Edit tool)
await app.register(rateLimit, {
  max: 5,
  timeWindow: '15 minutes',
  cache: 10000
});

// 4. Aplicar a rotas específicas (Edit tool)
app.post('/login', {
  config: {
    rateLimit: {
      max: 5,
      timeWindow: '15 minutes'
    }
  }
}, async (request, reply) => {
  // ... existing code
});
```

**PASSO 3: Validar**
- [x] Rate limit registrado
- [x] Rotas protegidas
- [x] Código compila
- [x] Funcionalidade preservada

**PASSO 4: Reportar**
```json
{
  "id": "P0-001",
  "status": "FIXED",
  "files": ["apps/api/src/routes/auth/index.ts", "apps/api/package.json"],
  "deps_added": ["@fastify/rate-limit@^11.0.0"],
  "tested": true
}
```

---

## 🎯 OUTPUT ESPERADO

Ao finalizar, você deve ter:

1. **Progress File**: `.code-fixes/progress/<area>-progress.json`
2. **Fix Report**: `.code-fixes/reports/<area>-fixes-applied.md`
3. **Gemini Worker Log**: `.code-fixes/gemini-workers/<area>.log`
4. **Código Modificado**: Arquivos corrigidos usando Edit/Write tools

---

## 📈 MÉTRICAS DE SUCESSO

Você só pode marcar como COMPLETO quando:
- ✅ **100% dos issues P0** da sua área foram corrigidos
- ✅ **100% dos issues P1** da sua área foram corrigidos
- ✅ **Testes passam** (se testes existirem)
- ✅ **Código compila** sem erros TypeScript
- ✅ **Progress file** atualizado com todos os fixes
- ✅ **Report final** gerado

---

## 🆘 ESCALATION

Se encontrar BLOCKER que impede progresso:

1. Documentar no progress file:
```json
{
  "id": "P0-005",
  "status": "BLOCKED",
  "blocker": {
    "reason": "Requires database migration but conflict with other areas",
    "needs": "Coordination with database-fixes agent",
    "escalated_at": "2025-11-01T23:45:00Z"
  }
}
```

2. Pular para próximo issue
3. Reportar blocker no output final

---

**BOA SORTE! Vamos corrigir esses 125 issues! 🚀**
