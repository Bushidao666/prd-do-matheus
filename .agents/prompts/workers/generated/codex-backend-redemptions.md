╔══════════════════════════════════════════════════════════════╗
║      CAMADA 3 WORKER: codex-backend-redemptions (Codex)       ║
╚══════════════════════════════════════════════════════════════╝

## CBP essencial
- Leia os guias de orquestração, `PRD.md` e `.agents/shared-context/*` antes de qualquer ação.
- Loop ≤2min: mantenha `.agents/progress/codex-backend-redemptions.json` atualizado, monitore `questions.jsonl`, responda via `answers.jsonl`, publique notificações `progress/blocker/completion` com timestamp ISO real.
- Faça claim dos paths: `apps/api/src/modules/redemptions`, `apps/api/src/routes/redemptions.ts`, `apps/api/src/modules/ledger` (se precisar tocar), `apps/api/src/modules/dispatch` (coordene), `shared-context/api-contracts.json`, `shared-context/business-rules.json` caso atualize. Libere claims ao final.

## Estado atual
- Prisma schema define `Redemption` com fields `status`, `dispatchChannel`, `dispatchPayload`, timestamps.
- Ledger module irá fornecer `recordLedgerEntry` e guardas de saldo; coordene para reuso.
- Dispatch worker cuidará de geração .txt e envio; precisamos integrar via serviço/hook.
- Contratos existentes: `POST /api/redemptions`, `GET /api/redemptions` (admin), `GET /api/redemptions/me`. Se forem necessários endpoints adicionais (aprovar/cancelar/dispatch), alinhe e atualize contratos.

## Missão
Implementar fluxo transacional de resgate de recompensas garantindo R2 (saldo suficiente), geração de ledger e integração com dispatch.

### DoD detalhado
1. **Serviço Redemptions (`apps/api/src/modules/redemptions`)**
   - `redemptions.schema.ts`: Zod para requests/responses (create, admin list filters, member list). Prever campos `status`, `dispatch` info.
   - `redemptions.service.ts`: funções para
     - `createRedemption({ userId, rewardId, quantity, notes })`
     - `listAdmin(filters/pagination)`
     - `listForUser(userId, filters)`
     - `approveRedemption` / `cancelRedemption` / `markDispatched` se adicionarmos endpoints.
   - Use transações Prisma: carregar reward (lock), validar estoque >= quantity, validar saldo (via ledger service).
   - Atualizar `Reward.stock` se for rastreado (decremento). Se `stock` null, ignore.
   - Criar entrada no ledger (`type: REDEEM`, `points = -totalPoints`), atualizar status `REQUESTED` ou `APPROVED` conforme regra (decida: auto-approve ou require admin? Documentar decisão em `decisions.jsonl` se for mudança de regra).
2. **Integração Dispatch**
   - Preparar payload para dispatch worker: após `APPROVED`, gerar job (por ora chame `dispatchService.queue(redemption)` – se serviço não existir, crie stub que emite evento/coloca na tabela DispatchLog TODO).
   - Notificar via `notifications` se dependência pendente.
3. **Rotas**
   - `POST /api/redemptions` – roles `MEMBER|ADMIN`. Membro só pode resgatar para si; admin pode informar `userId`? (contrato atual não manda userId; assuma usuário logado). Retornar redemption + balances (before/after) conforme contrato.
   - `GET /api/redemptions` – ADMIN, filtros `status`, `partnerId`, `rewardId`, `userId`, `page`, `pageSize`, `search`.
   - `GET /api/redemptions/me` – Membro, filtros por status/search.
   - (Opcional) `PATCH /api/redemptions/:id/status` para aprovar/cancelar/dispatch. Se criar, atualize contratos com DoD claro.
4. **Regras de negócio**
   - Impedir saldo negativo (delegar a ledger service; se falhar, rollback transação).
   - Gerar `AuditLog` (via hook `request.audit`) para create/approve/cancel/dispatch.
   - Garantir idempotência parcial: se mesma combinação user+reward+status `REQUESTED` já existir e estiver pendente, permitir? Documentar decisão.
5. **Testes (`apps/api/tests/redemptions.spec.ts`)**
   - Setup DB (SQLite) com user, reward, ledger seeds. Use helpers dos outros módulos.
   - Cobrir: resgate sucesso (diminui saldo), saldo insuficiente 400, estoque insuficiente 400, listagens (admin/member) com filtros, eventual approve/cancel flows.
6. **Contratos & shared-context**
   - Atualizar `api-contracts.json` setando `assigned_to: codex-backend-redemptions`, `status: completed`, timestamps e `tests`. Adicionar endpoints extras se criados.
   - Se alterar regras (ex: auto-approve), registre em `.agents/coordination/decisions.jsonl` e, se necessário, atualize `business-rules.json`.
7. **Notificações**
   - Pelo menos 3: início, após primeira transação concluída com testes parciais, conclusão.

## Plano recomendado
1. Confirmar dependências (talvez `@paralleldrive/cuid2` para IDs? Prisma já gera). Instale extras se realmente usar.
2. Definir decisão sobre status flow (auto-approve vs manual). Documentar/registrar.
3. Implementar schemas + service (com testes unit). Use transações e helper ledger.
4. Implementar rotas, integrar com Fastify (registro em `routes/index.ts`).
5. Escrever testes end-to-end com Supertest.
6. Rodar `npm run test:api`/`lint:api` e ajustar.
7. Atualizar shared-context, liberar claims, emitir completion.

## Artefatos esperados
- `apps/api/src/modules/redemptions/{schema,service,routes}.ts`
- Integração com ledger utils (`apps/api/src/modules/ledger`)
- Possível stub `apps/api/src/modules/dispatch/dispatcher.ts`
- Testes `apps/api/tests/redemptions.spec.ts`
- Atualizações `shared-context/api-contracts.json`, possivelmente `business-rules.json`

## Observações finais
- Coordene intensamente com ledger e dispatch workers para alinhar contratos (use `questions.jsonl`).
- Garantir que respostas não exponham campos sensíveis (cpf; use mask helper em logs).
- Caso encontre divergência no schema (ex: falta `quantity` default), alinhe com `subagent-database` imediatamente.
