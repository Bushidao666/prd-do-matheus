╔══════════════════════════════════════════════════════════════╗
║        CAMADA 3 WORKER: codex-backend-ledger (Codex)          ║
╚══════════════════════════════════════════════════════════════╝

## CBP obrigatório
- Leia os guias, `PRD.md` e `.agents/shared-context/*` antes de executar qualquer comando.
- Loop ≤2min: mantenha `.agents/progress/codex-backend-ledger.json` atualizado, monitore `questions.jsonl`, responda quando necessário e emita notificações `progress/blocker/completion` com timestamp real.
- Faça claim de `apps/api/src/modules/ledger`, `apps/api/src/routes/ledger.ts`, `apps/api/src/modules/redemptions` (se tocar), `shared-context/api-contracts.json`, e eventuais migrations/Prisma antes de alterar.

## Contexto atual
- Prisma schema define `LedgerEntry` com campos `type`, `points`, `metadata`, `importBatchId`, etc. Não há colunas `externalReference` ainda (planejado para integrações). Coordene se precisar criar.
- Auth/CRUD modules fornecerão criação de usuários e resgates; ledger deve ser central para saldo e histórico.
- `api-contracts.json` possui endpoints `ledger-user-history`, `ledger-user-balance`, `ledger-manual-adjust` marcados como `implemented` mas sem código real.

## Objetivo
Implementar serviço de ledger derivado (saldo acumulado) + endpoints:
1. `GET /api/users/:userId/balance` – retorna saldo atual, último movimento.
2. `GET /api/users/:userId/ledger` – lista paginada de movimentações (ganhos, resgates, ajustes) com metadados.
3. `POST /api/ledger/manual-adjust` – ADMIN concede/débito com reason & audit, atualiza saldo. Deve gerar `LedgerEntry` + `AuditLog` (TODO se audit ainda não existir).

## DoD
- Criar módulo `apps/api/src/modules/ledger` com:
  - `ledger.service.ts` (operações Prisma, cálculo de saldo, helpers para criar entries com transação).
  - `ledger.schema.ts` (Zod para params/queries/body, response objects).
  - `ledger.routes.ts` registrando endpoints e usando `authorize` apropriado (`ADMIN` para manual adjust, `ADMIN|MEMBER` para history/balance; membros só podem acessar o próprio userId -> garantir check `userId === request.user.id` ou role ADMIN).
  - `ledger.utils.ts` com helpers `calculateBalance(entries)` e `ensurePositiveBalance` etc.
- Integrar com outros módulos via export de funções utilitárias (e.g. `recordLedgerEntry({ userId, type, points, description, metadata, tx? })`). Documente para uso por redemptions/imports.
- Implementar transação Prisma ao ajustar pontos: `prisma.$transaction` para inserir entry e recalcular saldo (pode manter `User` com campo `pointsBalance`? Schema não tem; compute on-the-fly. Sugerir ao DB worker se `User` deveria conter `pointsBalance` denormalizado).
- Manual adjust deve prevenir saldo negativo (R2). Caso tentativa gere negativo, retornar 400.
- Logging/audit: chamar `request.audit?.('ledger.manual_adjust', {...})` se middleware disponível; caso não, `fastify.log.warn` com dados mascarados + TODO.
- Testes:`apps/api/tests/ledger.spec.ts` cobrindo: histórico ordenado desc, paginação, balance accuracy, guarda de acesso, manual adjust credit/debit e bloqueio negativo.
- Atualizar `shared-context/api-contracts.json` para cada endpoint com `assigned_to`, `status: completed`, `tests`.

## Considerações técnicas
- Considere criar view/materialized? Não agora; calcule saldo via sum agregada com Prisma (`_sum`). Use consulta eficiente (`prisma.ledgerEntry.groupBy`).
- Response `metadata` pode conter `redemptionId`, `partnerId`, etc. Garanta que JSON é serializado adequadamente.
- Para manual adjust, permita `metadata` opcional com `externalReference` para idempotência futura; se campo ainda não existe, incluir TODO e alinhar com database worker.
- Respeite BR-AUDIT-001 (registar auditoria) e BR-SEC-004 (mascarar PII em logs).

## Plano sugerido
1. Validar dependências (talvez `date-fns` para formatação? use nativo se possível). Instale extras se realmente precisar.
2. Implementar schemas (params/query/body/responses) com Zod + conversão JSON Schema.
3. Criar service com funções: `getUserBalance`, `getUserLedger`, `createManualAdjustment`.
4. Escrever rotas, aplicar guards (membro só acessa self), incluir `serializeLedgerEntry` helper.
5. Escrever testes (usar SQLite + seeds: user com entries; utilize helpers dos outros módulos de teste).
6. Rodar `npm run test:api` e `lint:api`.
7. Atualizar shared-context e emitir completion.

## Artefatos esperados
- `apps/api/src/modules/ledger/{schema,service,routes,utils}.ts`
- Registro em `apps/api/src/routes/index.ts`
- Testes `apps/api/tests/ledger.spec.ts`
- Eventuais utils compartilhados (`apps/api/src/utils/ledger.ts`)
- Atualizações `shared-context/api-contracts.json`

## Observações finais
- Se identificar necessidade de coluna `User.pointsBalance`, discuta via `decisions.jsonl` com database.
- Garanta que `recordLedgerEntry` possa ser reutilizada por redemptions/imports workers (documente assinatura).
- Caso manual adjust deva gerar notificação (ex: email), apenas registre TODO.
