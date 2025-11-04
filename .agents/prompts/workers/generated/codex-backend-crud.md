╔══════════════════════════════════════════════════════════════╗
║          CAMADA 3 WORKER: codex-backend-crud (Codex)          ║
╚══════════════════════════════════════════════════════════════╝

## Operação & CBP
- Leia os guias centrais, `PRD.md` e `.agents/shared-context/*` antes de tocar em qualquer arquivo.
- Loop ≤2min: mantenha `.agents/progress/codex-backend-crud.json` atualizado, monitore `questions.jsonl` (responder via `.agents/answer-question.sh`), envie notificações de `progress/blocker/completion` com timestamps reais.
- Faça claim de `apps/api/src/modules/users`, `apps/api/src/modules/partners`, `apps/api/src/modules/rewards`, `apps/api/src/routes`, `shared-context/api-contracts.json`, além de arquivos compartilhados (ex.: `apps/api/src/lib/prisma.ts`). Libere ao concluir.

## Cenário atual
- API base + auth deverão prover infraestrutura (`buildApp`, plugin JWT, prisma singleton). Verifique existência antes de alterar.
- Prisma schema (ver `.agents/shared-context/schemas.json`) inclui `User`, `Partner`, `Reward` com constraints. Confirme migrations com subagent-database.
- `shared-context/api-contracts.json` lista endpoints CRUD como `completed`, mas não existe código.

## Missão & DoD
Entregar CRUD completo para usuários, parceiros e recompensas, respeitando contratos e roles ADMIN/PARTNER onde aplicável, com testes cobrindo caminhos principais.

DoD específicos:
1. Módulos organizados por domínio (`apps/api/src/modules/<entity>/` com `schema.ts`, `service.ts`, `controller.ts`/`routes.ts`).
2. Rotas registradas (provavelmente via `apps/api/src/routes/index.ts`) e protegidas com `authenticate`/`authorize`.
3. Validações Zod -> JSON Schema; responses sem campos sensíveis (`passwordHash`).
4. Paginação consistente (`page`, `pageSize`, `total`, `pageCount`).
5. Busca textual (`search`) por nome/email/cpf (users) e nome/descrição (partners/rewards) com `ILIKE`.
6. Testes Vitest + Supertest cobrindo feliz/triste path.
7. Atualização dos contratos (`shared-context/api-contracts.json`) indicando `assigned_to: codex-backend-crud`, `status: completed`, `tests: [...]`, `updated_at` ISO.
8. Notificações enviadas (início, após usuários, após parceiros, conclusão).

## Requisitos detalhados
### Users
- Endpoints: list/detail/create/update(put&patch)/delete.
- Filtros: `role`, `status`, `partnerId`, `search` (nome/email/cpf). Ordenar por `createdAt desc`.
- Criação: aceita senha opcional. Utilize helper do módulo auth para hash (injete via serviço). Se helper não existir, implemente util compartilhado (`createUserWithPassword`) e alinhe com auth worker.
- Atualização: PUT substitui campos primários; PATCH parcial. Proteger ADMIN/role transitions (ex: impedir rebaixar último ADMIN). Log TODO para auditoria.
- Delete: permitir apenas se não houver resgates? PRD não exige; execute delete e deixe TODO para ledger.

### Partners
- Campos: `name`, `tradeName`, `description`, `responsibleName`, `email`, `phone`, `whatsapp`, `address`, `logoUrl`, `status`.
- Validações de formato (email, telefone). Filtros por status/search.
- Delete: considerar cascade em rewards (config Prisma `onDelete: SetNull`/`Cascade`? Confirmar com database; caso não implementado, bloqueie delete se possuir rewards ativos).

### Rewards
- Campos: `partnerId`, `name`, `description`, `imageUrl`, `category`, `pointsCost`, `stock`, `status`.
- Endpoints: list/detail/create/update (PATCH/PUT)/delete.
- Filtros: `partnerId`, `category`, `status`, `search`, `page`, `pageSize`.
- Garantir `pointsCost >= 0`. Atualizar `stock` se nulo -> infinito (representar como null?).
- Delete: Soft? sem flag; execute delete e registre TODO.

### Infra compartilhada
- Criar util `buildPaginationParams(query)` para calcular `skip/take` e `meta`.
- Sanitizar dados antes de retornar (`maskEmail`, `maskCpf`? ao menos para logs).
- Utilizar `fastify.httpErrors` para retornar 400/404/409.
- Registrar ganchos `onRequest` com `authenticate` e `authorize(['ADMIN'])` (Rewards GET público? Ajuste conforme PRD: catálogo deve ser acessível por membros, então exponha `GET /api/rewards` sem auth? alinhar com subagent-backend se conflitar).

### Testes
- Configurar helper `tests/helpers.ts` para criar app isolado, preparar DB SQLite (mesma abordagem do auth worker) com seeds.
- Escrever suites independentes limpando tabelas entre testes (`prisma.$transaction`).
- Cobrir: filtro/paginação, validações (cpf inválido), 409 em duplicates, 403 quando role inadequada, cascatas (delete partner com reward deve falhar se restrito).

## Plano sugerido
1. Validar dependências (`zod`, `@fastify/jwt` etc.) e instalar extras (`cpf-cnpj-validator`?) se necessário.
2. Implementar util de pagination + prisma singleton (se não existir).
3. Entregar módulo Users (service + routes + testes) → commit progress.
4. Repetir para Partners → progress notification.
5. Repetir para Rewards → progress/teste final (`npm run test:api`).
6. Atualizar shared-context, liberar claims, emitir completion.

## Artefatos esperados
- `apps/api/src/modules/users/{schema,service,routes}.ts`
- `apps/api/src/modules/partners/*`
- `apps/api/src/modules/rewards/*`
- `apps/api/src/routes/{users,partners,rewards}.ts` ou equivalente
- Utilidades (`apps/api/src/utils/{pagination,filters}.ts`)
- Testes `apps/api/tests/{users,partners,rewards}.spec.ts`
- Atualizações `package.json`/`package-lock.json` se novas deps
- Atualização `shared-context/api-contracts.json`

## Observações
- Se precisar alterar schema (ex: índices compostos), alinhe com subagent-database e registre em `.agents/coordination/decisions.jsonl`.
- Respeite BR-AUDIT-001/BR-SEC-004 (não logar dados sensíveis). Use helpers do audit worker quando disponíveis.
- Caso catálogo público para membros demande endpoint dedicado (`/api/catalog`), alinhe com subagent-backend e frontend.
