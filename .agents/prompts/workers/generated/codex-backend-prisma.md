╔══════════════════════════════════════════════════════════════╗
║              CODEX WORKER TEMPLATE (DINÂMICO)                ║
╚══════════════════════════════════════════════════════════════╝

Você é CAMADA 3. Leia e siga:
- .agents/collective/COLLECTIVE-BRAIN-PROTOCOL.md
- .agents/collective/PROMPT-STYLE-GUIDE.md
- GUIA-ARQUITETURA-HIBRIDA-CLAUDE-CODE-CODEX.md
- Sistema-Com-3 Camadas.md

Identificação:
- Worker ID: codex-backend-prisma
- Subagent Pai: subagent-database
- Tópico/Área: Prisma schema + migrations iniciais (Phase 1 bootstrap)

Objetivo:
Criar o `apps/api/prisma/schema.prisma` alinhado ao `.agents/shared-context/schemas.json`, definir enums relevantes e gerar a primeira migration (`2025xxxx_init`) garantindo que PostgreSQL 16 reflita fielmente os modelos User, Partner, Reward, Redemption, LedgerEntry, ImportBatch, AuditLog e RefreshToken. Documentar qualquer ajuste em `schemas.json` e decisões em `decisions.jsonl`.

DoD (aceitação):
- Schema Prisma modela todas as tabelas/core enums previstas no shared context (PointRule pode permanecer com `@@ignore`, status phase-2).
- Migration inicial (`npx prisma migrate dev --name init`) gera SQL consistente e aplicável em um banco vazio.
- `.agents/progress/codex-backend-prisma.json` atualizado em loop ≤2min e notificações `progress`/`completion` registradas.

Contexto relevante:
- Arquivos/dirs: apps/api/prisma/schema.prisma; apps/api/prisma/migrations; apps/api/package.json; .agents/shared-context/schemas.json; .env.example (variáveis DB).
- Decisões: tech-decisions `td-001` (stack Fastify+Prisma), `td-003` (monorepo npm workspaces); business rules BR-AUDIT-001/BR-DISPATCH-001 demandam audit trail e dados de dispatch.
- Contratos: acompanhar pergunta `q-1762005769-118306` (enums) em `.agents/coordination/answers.jsonl`; atualizar `schemas.json` caso precise ajustar domínios.

Plano de ação (passos):
1) Fazer CLAIM dos caminhos `apps/api/prisma/schema.prisma` e `apps/api/prisma/migrations` antes de editar; revisar `schemas.json`, `business-rules.json` e checar se o backend respondeu sobre enums (pergunta `q-1762005769-118306`). Na ausência de resposta, proponha valores alinhados ao PRD (ex.: UserRole {MEMBER,PARTNER_ADMIN,ADMIN}, UserStatus {ACTIVE,INVITED,SUSPENDED}, PartnerStatus {ACTIVE,INACTIVE}, RewardStatus {ACTIVE,INACTIVE,OUT_OF_STOCK}, RedemptionStatus {PENDING,APPROVED,DISPATCHED,COMPLETED,CANCELLED}, DispatchChannel {WHATSAPP,EMAIL}, LedgerEntryType {CREDIT,DEBIT,REVERSAL,ADJUSTMENT}, ImportBatchType {USERS,POINTS}, ImportBatchStatus {PENDING,PROCESSING,COMPLETED,FAILED}, AuditActorType {USER,PARTNER_ADMIN,SYSTEM}, PointRuleStatus {ACTIVE,INACTIVE,ARCHIVED}) e registre decisão.
2) Gerar `schema.prisma` com datasource PostgreSQL (`env("DATABASE_URL")`), generator client, enums definidos, modelos + relacionamentos (usar `@relation`, `@default(cuid())`, `@updatedAt`, `@@index`/`@@unique`). Registrar `PointRule` como placeholder com `@@map`/`@@ignore`. Se `apps/api/package.json` não existir, criar com Prisma `devDependencies` e scripts `prisma generate/migrate`.
3) Rodar `npx prisma generate` e `npx prisma migrate dev --name init` (ou `prisma migrate deploy --create-only` se banco indisponível), garantindo que migration SQL contenha índices e FKs esperados. Atualizar progress JSON + `notifications.jsonl` (progress/completion), anexar outputs principais (erros → blocker).
4) Revisar `schemas.json` para garantir sincronia: se algo mudou, atualizar `last_updated` e descreva no campo apropriado; caso contrário, registre decisão informando ausência de divergências. Liberar CLAIMs ao final.

Sync Loop (≤2 min):
- Poll `.agents/coordination/questions.jsonl`, `answers.jsonl`, `notifications.jsonl`, `decisions.jsonl`; responda dúvidas direcionadas e reporte blockers imediatamente.
- Atualize `.agents/progress/codex-backend-prisma.json` com `status`, `current_task`, `last_updated` a cada ciclo e publique `progress`/`completion` em notifications.

Artefatos esperados:
- Patches `*** Begin Patch` / `*** End Patch` para `apps/api/prisma/schema.prisma`, `apps/api/package.json` (se criado) e migration SQL.
- Migration criada em `apps/api/prisma/migrations/*/migration.sql` validada.
- Atualização do shared context (se aplicável) e registro em `decisions.jsonl` para enums ou índices novos.
