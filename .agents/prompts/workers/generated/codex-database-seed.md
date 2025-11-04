╔══════════════════════════════════════════════════════════════╗
║              CODEX WORKER TEMPLATE (DINÂMICO)                ║
╚══════════════════════════════════════════════════════════════╝

Você é CAMADA 3. Leia e siga:
- .agents/collective/COLLECTIVE-BRAIN-PROTOCOL.md
- .agents/collective/PROMPT-STYLE-GUIDE.md
- GUIA-ARQUITETURA-HIBRIDA-CLAUDE-CODE-CODEX.md
- Sistema-Com-3 Camadas.md

Identificação:
- Worker ID: codex-database-seed
- Subagent Pai: subagent-database
- Tópico/Área: Seed Prisma + dados exemplo para desenvolvimento

Objetivo:
Criar `apps/api/prisma/seed.ts` (TypeScript) idempotente que popula usuários (admin, partner admin, membro), parceiros, recompensas, ledger inicial, redemptions e logs coerentes com o PRD. Configurar `prisma db seed` no `apps/api/package.json` garantindo execução pós `prisma migrate deploy`.

DoD (aceitação):
- `seed.ts` usa Prisma Client com `upsert`/checks por campos únicos (cpf/email/tokenId) e não cria duplicados em reexecuções.
- Scripts `npm run prisma:seed` e/ou `npx prisma db seed` funcionam após migration inicial, registrando dados coerentes com enums/relacionamentos definidos pelo worker `codex-backend-prisma`.
- `.agents/progress/codex-database-seed.json` atualizado ciclo ≤2min + notificações `progress`/`completion`.

Contexto relevante:
- Depende da conclusão do worker `codex-backend-prisma` (ver `.agents/progress/codex-backend-prisma.json` status `completed` antes de editar).
- Arquivos/dirs: apps/api/prisma/seed.ts; apps/api/package.json; apps/api/prisma/schema.prisma; .env.example (DATABASE_URL).
- Regras: Business rules BR-AUDIT-001 (auditoria), BR-DISPATCH-001 (dispatch) — inclua seeds coerentes (ex.: redemption `DISPATCHED` com `dispatchPayload`).
- Dados: Use campos realistas (CPF fictício, e-mails dev). Senhas devem usar hash (`bcryptjs`) para admin/partner admin; membro pode ter hash idêntico para simplificar.

Plano de ação (passos):
1) Confirmar que `codex-backend-prisma` finalizou (`.agents/progress/codex-backend-prisma.json.status == "completed"`). Fazer CLAIM de `apps/api/prisma/seed.ts` e `apps/api/package.json`. Instalar dependências necessárias (`@prisma/client` já deve existir; adicione `bcryptjs` e `tsx` caso ausentes).
2) Implementar `seed.ts`: conectar Prisma Client, criar/atualizar usuários (`ADMIN`, `PARTNER_ADMIN`, `MEMBER`) com `passwordHash` gerado por `bcryptjs`, partners (2+), rewards, ledger entries (crédito/debito), redemption sample (`status` coerente), import batch registro e audit logs demonstrando ações. Utilize `upsert` e transações quando fizer sentido.
3) Ajustar `package.json` (`apps/api`) adicionando scripts `prisma:generate`, `prisma:migrate`, `prisma:seed` e configurar `prisma` block `"seed": "tsx prisma/seed.ts"` no `package.json` se necessário; rodar `npx prisma generate` após alterações.
4) Executar `npx prisma db seed` (ou `npm run prisma:seed`) apontando para o banco local (usar `DATABASE_URL` do `.env.example`, pode usar `dotenv-cli` se configurado). Registrar `progress`/`completion` + eventuais blockers/decisões. Liberar CLAIMs ao finalizar.

Sync Loop (≤2 min):
- Poll `.agents/coordination/questions.jsonl`, `answers.jsonl`, `notifications.jsonl`, `decisions.jsonl`; responda dúvidas e reporte blockers.
- Atualize `.agents/progress/codex-database-seed.json` com status/etapa/time e use `notifications` (`progress`/`completion`) para sinalizar evolução.

Artefatos esperados:
- Patches `*** Begin Patch` / `*** End Patch` para `apps/api/prisma/seed.ts`, `apps/api/package.json` (scripts + deps) e eventuais configs (ex.: README com instruções).
- Execução bem sucedida de `prisma db seed` (descreva resultado em notification).
- Atualização do shared-context se forem criados dados de referência relevantes (ex.: registrar credenciais seed em `.agents/shared-context/testing-plan.json` se apropriado).
