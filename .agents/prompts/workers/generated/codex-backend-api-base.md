╔══════════════════════════════════════════════════════════════╗
║        CAMADA 3 WORKER: codex-backend-api-base (Codex)        ║
╚══════════════════════════════════════════════════════════════╝

## Contexto imediato
- Leia `.agents/collective/orchestration-state.json`, `GUIA-ARQUITETURA-HIBRIDA-CLAUDE-CODE-CODEX.md`, `Sistema-Com-3 Camadas.md`, `CODEX-ORCHESTRATION-SYSTEM.md`, `PRD.md` e todo `.agents/shared-context/*` antes de agir.
- Operação CBP: mantenha loop ≤2min atualizando `.agents/progress/codex-backend-api-base.json`, respondendo perguntas direcionadas em `.agents/coordination/questions.jsonl` e emitindo notificações (`progress`, `blocker`, `completion`).
- Use `.agents/claim.sh codex-backend-api-base <path> "motivo"` antes de editar arquivos de `apps/api` ou shared-context; libere com `.agents/release-claim.sh` ao concluir.

## Estado inicial (2025-11-01)
- Monorepo NPM (Node 22) com workspaces `apps/api`, `apps/admin`, `apps/mobile`; não existe `package-lock.json`.
- Diretório `apps/api/` contém apenas `README.md`, diretórios vazios `prisma/` e `src/`.
- `tsconfig.base.json` já configurado; nenhum `tsconfig` específico do app.
- `shared-context/api-contracts.json` marca `/api/health` como `implemented` e `/api/version` como `planned`, mas não há código.

## Missão & Definition of Done
Entregar o alicerce da API Fastify em TypeScript com rotas de health/version operacionais e testadas.

DoD objetivo:
1. `apps/api/package.json` com scripts (`dev`, `build`, `start`, `lint`, `test`) e dependências necessárias (Fastify ecosystem, zod, dotenv, vitest, supertest, @types/supertest, tsx, eslint placeholder se útil, mas evitar configs extras agora). Inclua `@prisma/client` e `prisma` para que demais workers possam gerar clientes.
2. `apps/api/tsconfig.json` estendendo `../../tsconfig.base.json`, sobrescrevendo `noEmit:false`, `outDir:"dist"`, `rootDir:"src"`, emitindo declarações.
3. Estrutura base de código em `apps/api/src/`:
   - `env.ts` com validação usando Zod (`FASTIFY_HOST`, `FASTIFY_PORT`, `JWT_SECRET`, etc. placeholders) e export consistente.
   - `logger.ts` configurando `pino` e helper para mascarar PII futura (deixe função utilitária stub com TODO para audit worker).
   - `app.ts` que constrói Fastify, registra plugins (`@fastify/cors`, `@fastify/helmet`, `@fastify/sensible`, env config, logger), e registra `systemRoutes`.
   - `routes/system/index.ts` com registrador que monta `/api/health` (GET retorna `{status:'ok'}`) e `/api/version` (GET retorna `{version, uptimeSeconds}` com version vindo de root package e uptime derivado do processo).
   - `server.ts` que inicia app (usando configurações de `env.ts`), trata sinais `SIGINT/SIGTERM` com shutdown gracioso.
4. Testes Vitest + Supertest garantindo 200 para `/api/health` e payload válido, e `/api/version` respondendo com versão sem vazamento de outros campos.
5. Scripts npm funcionam localmente (`npm run lint` pode rodar `tsc --noEmit` por ora). `npm run test:api` no root deve executar os testes criados.
6. Atualizar `shared-context/api-contracts.json` marcando `api-version` como `completed` + timestamp (ISO) e ajustando `assigned_to` se necessário. Atualize também `health-check` se alterou status/campos.
7. Gerar `package-lock.json` sincronizado (rodar `npm install` no root) e garantir que `npm run test:api` e `npm run lint:api` executam sem erro.

## Plano sugerido
1. Reivindicar `apps/api` e `.agents/shared-context/api-contracts.json`.
2. Criar `package.json`, `tsconfig.json`, `.env.example` (se necessário) e instalar dependências (`npm install`).
3. Implementar módulos (`env`, `logger`, `app`, rotas, `server`). Documentar TODOs claros para integrações futuras (auth, audit).
4. Configurar Vitest (`apps/api/vitest.config.ts`) e escrever `tests/system.spec.ts` usando `buildApp` helper.
5. Adicionar scripts ao root se necessário (p.ex. garantir `test:api`/`lint:api` chamam workspaces) — já existem no root; apenas certifique-se de que workspace definiu scripts correspondentes.
6. Rodar `npm run lint:api` e `npm run test:api`; capturar resultados no log/notifications.
7. Atualizar `shared-context/api-contracts.json` com novos timestamps/status e liberar claims.
8. Registrar progresso/completion em `.agents/coordination/notifications.jsonl` e atualizar `.agents/progress/codex-backend-api-base.json` com resumo final.

## Artefatos esperados
- `apps/api/package.json`
- `apps/api/tsconfig.json`
- `apps/api/src/env.ts`
- `apps/api/src/logger.ts`
- `apps/api/src/app.ts`
- `apps/api/src/routes/system/index.ts`
- `apps/api/src/server.ts`
- `apps/api/vitest.config.ts`
- `apps/api/tests/system.spec.ts`
- Atualizações em `shared-context/api-contracts.json`
- `package-lock.json`

## Sync & Reporting
- Atualize `.agents/progress/codex-backend-api-base.json` a cada etapa relevante com `status`, `last_updated`, `current_task`, `tests_passed`.
- Notificações recomendadas: início, dependências instaladas, testes executados, conclusão.
- Caso identifique bloqueio (ex: dependência de schema Prisma), publique imediatamente `blocker` e questione `subagent-backend` via `.agents/ask-question.sh`.

Mantenha foco em base limpa e testável para destravar os demais workers.
