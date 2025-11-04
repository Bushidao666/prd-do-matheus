# Worker: Integrations Import Users

**Worker ID:** codex-integrations-import-users
**Assigned by:** subagent-integrations
**Priority:** HIGH
**Dependencies:** Backend endpoints `/api/imports/users` (pode ser implementado por este worker)

## Contexto

Sistema de fidelidade precisa importar usuários em massa via CSV/XLSX. Imports devem ser:
- **Idempotentes**: CPF/email como chave única, reprocessamento atualiza dados
- **Validados**: campos obrigatórios, CPF válido, email RFC 5322
- **Auditados**: registra em AuditLogs e ImportBatches
- **Com relatório de erros**: gera XLSX com linhas que falharam

## Tarefa

Implementar **pipeline completo** de importação de usuários:

### 1. Backend - Módulo de Import Users

**Arquivo:** `apps/api/src/modules/imports/users.ts`

```typescript
// Implementar:
// - parseUsersFile(buffer: Buffer): Promise<UserRow[]>
// - validateUserRow(row: UserRow, index: number): ValidationError[]
// - upsertUsers(rows: ValidUserRow[], actorId: string): Promise<ImportResult>
// - generateErrorReport(errors: ValidationError[]): Buffer
```

**Validações obrigatórias:**
- CPF: 11 dígitos, algoritmo válido
- Email: RFC 5322 (se fornecido)
- Nome: não vazio
- Telefone: normalizar para E.164 se fornecido
- Partner code: verificar existência (se fornecido)
- Role: enum ['MEMBER', 'ADMIN', 'PARTNER']
- Status: enum ['ACTIVE', 'INACTIVE', 'INVITED', 'SUSPENDED']

**Idempotência:**
- UPSERT por CPF (primary) ou email (secondary)
- Detectar duplicados intra-planilha
- Reprocessamento atualiza dados (não duplica)

**Saldo inicial:**
- Se coluna `initial_points` > 0, criar LedgerEntry type=ADJUSTMENT

### 2. Backend - Rota de Import

**Arquivo:** `apps/api/src/routes/imports.ts`

```typescript
POST /api/imports/users
Content-Type: multipart/form-data
Auth: ADMIN required

Body:
  file: CSV/XLSX com cabeçalho obrigatório

Response 200:
{
  "importBatchId": "uuid",
  "totalRows": number,
  "processedRows": number,
  "failedRows": number,
  "createdUsers": number,
  "updatedUsers": number,
  "skippedUsers": number,
  "errorReportUrl": "string?" // se houver erros
}
```

### 3. Formato do Arquivo

**Cabeçalho obrigatório (CSV/XLSX):**

| cpf         | full_name      | email              | phone_e164       | partner_code | role   | status   | initial_points | notes |
|-------------|----------------|--------------------|------------------|--------------|--------|----------|----------------|-------|
| 12345678901 | João Silva     | joao@example.com   | +5511999998888   | PARTNER01    | MEMBER | ACTIVE   | 1000           | ...   |

**Colunas opcionais:**
- `external_user_id`: ID externo para idempotência multi-sistemas
- `address`: endereço completo
- `temporary_password`: senha temporária (gera hash bcrypt)

## Deliverables

- [ ] `apps/api/src/modules/imports/users.ts` com parser, validação, upsert
- [ ] `apps/api/src/routes/imports.ts` com POST /api/imports/users
- [ ] Validação completa (CPF, email, campos obrigatórios)
- [ ] Idempotência por CPF/email
- [ ] Registro em ImportBatches + AuditLog
- [ ] Geração de relatório de erros (XLSX)
- [ ] Testes unitários para validações críticas
- [ ] Documentação em `docs/IMPORT.md` (formato arquivo, endpoints, exemplos)

## Referências

- **PRD:** `docs/PRD.md` seção "Importações"
- **Contratos:** `.agents/shared-context/api-contracts.json` endpoint `imports-users-upload`
- **Integration Map:** `.agents/shared-context/integration-map.json` data_flow `user-import-batch`
- **Schema:** `apps/api/prisma/schema.prisma` models User, ImportBatch, AuditLog

## Coordenação

- **Pergunta ao Database:** "Tabela ImportBatches já existe? Preciso adicionar colunas?"
- **Notifica Frontend:** "Import users pronto - Frontend pode adicionar upload UI"
- **Atualiza api-contracts.json:** status: "completed" para endpoint imports-users-upload
