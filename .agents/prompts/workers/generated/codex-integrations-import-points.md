# Worker: Integrations Import Points

**Worker ID:** codex-integrations-import-points
**Assigned by:** subagent-integrations
**Priority:** HIGH
**Dependencies:** Backend endpoints `/api/imports/points` + coluna `externalReference` em LedgerEntry

## Contexto

Sistema de fidelidade precisa importar lançamentos de pontos (créditos/débitos) em massa via CSV/XLSX. Imports devem ser:
- **Idempotentes**: `external_reference` como chave única, reprocessamento ignora duplicados
- **Validados**: CPF existe, pontos dentro de limites, saldo não negativo
- **Auditados**: registra em ImportBatches + AuditLogs
- **Com dry-run**: modo preview sem commit para conferência

## Tarefa

Implementar **pipeline completo** de importação de pontos:

### 1. Backend - Schema Update (coordenar com Database)

**Arquivo:** `apps/api/prisma/schema.prisma`

Adicionar coluna em LedgerEntry:
```prisma
model LedgerEntry {
  id                String   @id @default(uuid())
  // ... campos existentes ...
  externalReference String?  @unique @map("external_reference") // Para idempotência
  importBatchId     String?  @map("import_batch_id")
  importBatch       ImportBatch? @relation(fields: [importBatchId], references: [id])
}
```

### 2. Backend - Módulo de Import Points

**Arquivo:** `apps/api/src/modules/imports/points.ts`

### 3. Backend - Rota de Import

**Arquivo:** `apps/api/src/routes/imports.ts`

```typescript
POST /api/imports/points?dryRun=true
Content-Type: multipart/form-data
Auth: ADMIN required

Response 200:
{
  "importBatchId": "uuid",
  "totalRows": number,
  "processedRows": number,
  "failedRows": number,
  "totalPointsProcessed": number,
  "dryRun": boolean
}
```

### 4. Formato do Arquivo

**Cabeçalho obrigatório (CSV/XLSX):**

| cpf         | pontos | descricao                 | external_reference | occurred_at         |
|-------------|--------|---------------------------|--------------------|---------------------|
| 12345678901 | 500    | Coleta de recicláveis     | REF-2025-001       | 2025-10-15 14:30    |
| 98765432100 | -200   | Ajuste manual             | ADJ-2025-042       | 2025-10-20 10:00    |

## Deliverables

- [ ] Migration: adicionar `externalReference` em LedgerEntry (coordenar com Database)
- [ ] `apps/api/src/modules/imports/points.ts` com parser, validação, processamento
- [ ] `apps/api/src/routes/imports.ts` com POST /api/imports/points
- [ ] Idempotência via `external_reference`
- [ ] Dry-run mode (preview sem commit)
- [ ] Registro em ImportBatches + AuditLog
- [ ] Documentação em `docs/IMPORT.md`

## Referências

- **Contratos:** `.agents/shared-context/api-contracts.json` endpoint `imports-points-upload`
- **Integration Map:** `.agents/shared-context/integration-map.json` data_flow `points-import-batch`

## Coordenação

- **Pergunta ao Database:** "Posso adicionar coluna externalReference em LedgerEntry?"
- **Notifica Frontend:** "Import points pronto com dry-run mode"
