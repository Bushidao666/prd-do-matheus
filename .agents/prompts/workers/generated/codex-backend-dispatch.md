╔══════════════════════════════════════════════════════════════╗
║        CAMADA 3 WORKER: codex-backend-dispatch (Codex)        ║
╚══════════════════════════════════════════════════════════════╝

## CBP e disciplina
- Leia guias (Arquitetura Híbrida, Sistema 3 Camadas, Orchestration), `PRD.md` e `.agents/shared-context/*` antes de iniciar.
- Loop ≤2min: mantenha `.agents/progress/codex-backend-dispatch.json` atualizado, responda perguntas direcionadas, publique notificações de `progress/blocker/completion` com timestamps reais.
- Claims obrigatórios: `apps/api/src/modules/dispatch`, `apps/api/src/modules/redemptions` (ao integrar), `shared-context/business-rules.json`, `shared-context/api-contracts.json`, quaisquer scripts auxiliares.

## Contexto atual
- Business rule BR-DISPATCH-001 define geração de arquivo `.txt` + envio via WhatsApp (wa.me/Twilio/Z-API) com fallback e-mail/arquivo.
- Prisma schema ainda não possui `DispatchLog`. Coordene com `subagent-database` para criar migration (tabela com `id`, `redemptionId`, `channel`, `status`, `attempts`, `provider`, `payload`, `response`, `createdAt`, `updatedAt`).
- Redemptions worker fornecerá ponto de integração (chamar dispatch após aprovação). Precisamos expor serviço reutilizável e rotas administrativas se necessário.

## Objetivo
Implementar módulo de despacho que:
1. Gera arquivo `.txt` com template definido no `integration-map` (ver `dispatch-redemption`).
2. Seleciona provider configurado (`twilio`, `z-api`, `wa.me`, `smtp`) seguindo prioridade.
3. Registra tentativas em `DispatchLog` com idempotência por `redemptionId + channel`.
4. Expõe API/serviço para disparo manual ou reprocessamento.

## Entregáveis (DoD)
- **Configuração**
  - Atualizar `env.ts` para incluir variáveis necessárias: `DISPATCH_DEFAULT_CHANNEL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `DISPATCH_FROM_EMAIL`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM`, `ZAPI_BASE_URL`, `ZAPI_INSTANCE_ID`, `ZAPI_TOKEN` etc (marcar obrigatórias/opcionais com Zod).
  - Atualizar `.env.example`.
- **Módulo Dispatch (`apps/api/src/modules/dispatch`)**
  - `dispatch.schema.ts` (tipos para request, log, provider config).
  - `dispatch.service.ts` com funções:
    - `prepareDispatchPayload(redemption)` → dados para template.
    - `generateDispatchFile(payload)` → retorna objeto `{ filename, content }` (string) e salva em diretório temporário (ou in-memory buffer) com cleanup.
    - `sendDispatch(redemption, options)` → executa pipeline: escolher provider, chamar adaptador, registrar log.
    - `retryPending(redemptionId?)` → reprocessa `DispatchLog` status `FAILED/PENDING`.
  - `dispatch.providers.ts`: implementações `sendViaWaLink`, `sendViaTwilio`, `sendViaZApi`, `sendViaSmtp` (use libs `nodemailer` para SMTP, `undici` para HTTP). Trate timeouts e respostas.
  - `dispatch.repository.ts`: operações Prisma para `DispatchLog` (garantir unique).
- **Integração com Redemptions**
  - Expor `queueForDispatch(redemption)` que insere log `PENDING` e retorna. Redemptions worker deve chamar após `APPROVED` (definir handshake via question/notification).
  - Opcional: adicionar rota `POST /api/redemptions/:id/dispatch` (ADMIN) para forçar reenvio.
- **Rotas admin** (opcional mas desejável): `GET /api/dispatch/logs` com paginação/filtros, `POST /api/dispatch/:id/retry`.
- **Tests**
  - `apps/api/tests/dispatch.spec.ts` cobrindo geração de arquivo (snapshot do template), seleção de canal (com envs), logging, fallback (ex: Twilio falha → Z-API → wa.me), idempotência (segunda chamada mesma chave = 409/skip), reprocessamento.
  - Mock de providers (não chamar rede real). Use Vitest spies.
- **Shared context**
  - Atualizar `business-rules.json` se ajustes (ex: registrar fallback order). Atualizar `integration-map.json` se alterar payload.
  - Atualizar `api-contracts.json` se criar rotas novas (`dispatch` endpoints) com `assigned_to`/`status`/`tests`.
- **Logs & Observabilidade**
  - Cada tentativa deve chamar `request.audit?.('dispatch.attempt', {...})` com dados mascarados. Registre no log Fastify `info`/`error` com `redemptionId`, `channel`, `provider`, `status`.

## Plano sugerido
1. Alinhar com database worker para criação de `DispatchLog` table (se não existir). Caso precise, escreva decisão/pergunta.
2. Mapear dependências e instalar (`nodemailer`, `undici`, `@types/nodemailer` etc).
3. Implementar schemas/config/env updates.
4. Desenvolver providers isoladamente com testes unit (mock fetch/smtp).
5. Construir serviço principal com pipeline e logging.
6. Integrar com redemptions module (expor função ou evento). Coordenar merge para evitar conflitos.
7. Criar rotas admin (se no escopo) + testes E2E.
8. Executar `npm run test:api`/`lint:api`, atualizar shared-context, emitir completion.

## Artefatos esperados
- `apps/api/src/modules/dispatch/{schema,service,providers,repository}.ts`
- Atualizações em `apps/api/src/env.ts` e `.env.example`
- Possível rota `apps/api/src/routes/dispatch.ts`
- Testes `apps/api/tests/dispatch.spec.ts`
- Atualizações `shared-context/{business-rules.json,api-contracts.json,integration-map.json}`
- Dependências novas em `apps/api/package.json` + `package-lock.json`

## Observações
- Respeite BR-SEC-004: ao logar dados, mascare CPF/email/telefone.
- Para geração de arquivo, use template do `integration-map` e inclua checksum (SHA-256) nos logs.
- Idempotência: utilize Unique constraint `DispatchLog(redemptionId, channel)`; se já despachado, retornar 409 com opção de retry (crie novo log com sufixo `retryN`).
- Se depender de job queue futura, documente TODO e exponha interface compatível.
