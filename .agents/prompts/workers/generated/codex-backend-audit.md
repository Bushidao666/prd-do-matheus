╔══════════════════════════════════════════════════════════════╗
║         CAMADA 3 WORKER: codex-backend-audit (Codex)          ║
╚══════════════════════════════════════════════════════════════╝

## CBP padrão
- Leia guias principais, `PRD.md` e `.agents/shared-context/*` antes de iniciar.
- Loop ≤2min: atualize `.agents/progress/codex-backend-audit.json`, responda perguntas, publique notificações `progress/blocker/completion` com timestamps reais.
- Faça claim de `apps/api/src/plugins/audit`, `apps/api/src/modules/audit`, `apps/api/src/logger.ts`, `shared-context/business-rules.json`, `shared-context/api-contracts.json` (caso exponha rotas admin), `shared-context/schemas.json` se ajustar.

## Contexto
- Business rules BR-AUDIT-001 e BR-SEC-004 exigem auditoria de operações críticas e mascaramento de PII em logs.
- Prisma schema possui tabela `AuditLog` com campos `actorId`, `actorType`, `action`, `entityName`, `entityId`, `changes`, `metadata`.
- Outros módulos (auth, CRUD, ledger, redemptions, dispatch) precisam de helper `request.audit()` e `maskSensitive` comum.

## Objetivo
Entregar middleware/auditoria completo:
1. Decorar Fastify `request.audit`/`reply.audit`, registrando entrada em `AuditLog` com contexto.
2. Disponibilizar helper `maskSensitive` para logs (e integrá-lo a `logger.ts`).
3. Implementar interceptors para mascarar PII automaticamente em logs (`req.log`, `fastify.log`).
4. Expor rota admin opcionais para consulta de audit logs (`GET /api/audit/logs`).

## DoD
- `apps/api/src/plugins/audit.ts` registrando hook `onRequest`/`preHandler` para anexar `request.audit` que aceita (`action`, `entity`, `entityId?`, `changes?`, `metadata?`).
  - Auto-popular `actorId`/`actorType` com base em `request.user` (se autenticado) ou `system`.
  - Registrar `ip`, `userAgent`, `requestId` em metadata.
- `apps/api/src/modules/audit/audit.service.ts` com função `recordAuditEntry(data, tx?)` utilizando Prisma. Permitir uso dentro de transações.
- `maskSensitive(value)` util compartilhado: mascarar CPF (ex: `***1234`), email (`f***@domain`), phone, tokens. Integrar com logger (pino serializer) e request audit.
- Atualizar `apps/api/src/logger.ts` para usar serializers Pino custom (masking fields).
- Hook `onSend` para registrar `responseTime` / `statusCode` em metadata? (opcional).
- Rota `GET /api/audit/logs` (ADMIN) com filtros (`actorId`, `entityName`, `action`, data range, search) e paginação. Atualizar `api-contracts.json` com esse endpoint (status `planned` → `completed`).
- Testes `apps/api/tests/audit.spec.ts` cobrindo: 
  - `request.audit` grava entrada com actor/resumo.
  - Máscara em CPF/email.
  - Rota listagem retorna dados paginados e respeita filtros.
- Atualizar `business-rules.json` se implementar novos mecanismos (ex: mascaramento padronizado).
- Registrar decisão/todo se necessário (ex: flush assíncrono vs síncrono).

## Plano recomendado
1. Instalar dependências extras se desejar (ex: `fastify-plugin`, `pino-pretty` já?).
2. Implementar utils de mascaramento em `apps/api/src/utils/mask.ts` e reexport no logger/audit.
3. Criar plugin audit com `fastify.decorateRequest('audit', ...)` e `fastify.addHook('onRequest')`.
4. Implementar service e integrações com Prisma.
5. Criar rota admin + testes (Supertest) com seeds.
6. Garantir que outros módulos possam importar `auditService.record`/`request.audit` sem ciclos.
7. Atualizar shared-context & notificações.

## Artefatos esperados
- `apps/api/src/plugins/audit.ts`
- `apps/api/src/utils/mask.ts`
- `apps/api/src/logger.ts` atualizado
- `apps/api/src/modules/audit/{service,routes,schema}.ts`
- Testes `apps/api/tests/audit.spec.ts`
- Atualizações em `shared-context/api-contracts.json` e `business-rules.json`

## Observações finais
- Operações auditadas mínimas: auth login/logout/register, CRUD (create/update/delete), ledger manual adjust, redemptions create/approve/cancel, dispatch send. Documente rapidamente no README ou `audit.service.ts` para orientar outros workers.
- Certifique-se de que logs não contenham campos inteiros sensíveis (aplique mask antes do `fastify.log` / `req.log`).
- Caso performance seja preocupação, considere enfileirar auditoria (TODO). Por ora, gravação síncrona é aceitável.
