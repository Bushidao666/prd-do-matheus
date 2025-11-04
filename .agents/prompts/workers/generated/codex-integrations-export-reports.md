# Worker: Integrations Export Reports

**Worker ID:** codex-integrations-export-reports
**Assigned by:** subagent-integrations
**Priority:** MEDIUM
**Dependencies:** Backend endpoints `/api/reports/*`

## Contexto

Admins precisam exportar relatórios consolidados em XLSX com:
- Múltiplas abas (Users, PointsLedger, Redemptions, Catalog)
- Máscara de PII (logs mascarados, arquivos com hash)
- Auditoria de downloads (AuditLog action=GENERATE_REPORT)
- Cache de 15 minutos para evitar regeneração

## Tarefa

Implementar **pipeline completo** de exportação de relatórios:

### 1. Backend - Módulo de Reports

**Arquivo:** `apps/api/src/modules/reports/index.ts`

```typescript
// Implementar:
// - generateUsersReport(filters: ReportFilters): Promise<Buffer>
// - generateLedgerReport(filters: ReportFilters): Promise<Buffer>
// - generateRedemptionsReport(filters: ReportFilters): Promise<Buffer>
// - generateConsolidatedReport(filters: ReportFilters): Promise<Buffer>
```

**Biblioteca recomendada:** `exceljs` ou `xlsx`

### 2. Backend - Rotas de Reports

**Arquivos:** 
- `apps/api/src/routes/reports.ts`

```typescript
GET /api/reports/users?partnerId=X&dateFrom=Y&dateTo=Z
GET /api/reports/redemptions?status=APPROVED&partnerId=X
GET /api/reports/consolidated?partnerId=X&dateFrom=Y&dateTo=Z

Auth: ADMIN required

Response 200:
Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
Content-Disposition: attachment; filename="report-{type}-{timestamp}.xlsx"
```

### 3. Workbook Layout

**Aba "Users":**
- cpf, full_name, email, phone_e164, status, current_points, partner_code

**Aba "PointsLedger":**
- entry_id, cpf, activity_code, points_delta, balance_after, occurred_at

**Aba "Redemptions":**
- redemption_id, cpf, item_name, partner_code, points_cost, status, requested_at

### 4. Caching e Performance

- Cache em memória (15min) baseado em hash de filtros + actor_id
- Se geração > 5s, retornar HTTP 202 com polling endpoint
- Máximo 100k linhas por aba (adicionar paginação se necessário)

### 5. Auditoria

**AuditLog:**
```typescript
action: 'GENERATE_REPORT'
entity: 'Report'
entityId: reportType
actorId: userId
metadata: { reportType, filters, rowCount, fileSize, cached }
```

## Deliverables

- [ ] `apps/api/src/modules/reports/index.ts` com geração de XLSX
- [ ] `apps/api/src/routes/reports.ts` com GET endpoints
- [ ] Múltiplas abas (Users, Ledger, Redemptions)
- [ ] Cache de 15min
- [ ] Registro em AuditLog
- [ ] Documentação em `docs/REPORTS.md`

## Referências

- **Contratos:** `.agents/shared-context/api-contracts.json` endpoints `/api/reports/*`
- **Integration Map:** `.agents/shared-context/integration-map.json` data_flow `export-reports`

## Coordenação

- **Notifica Frontend:** "Export reports pronto - Frontend pode adicionar botão de download"
