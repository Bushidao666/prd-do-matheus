╔══════════════════════════════════════════════════════════════╗
║          CAMADA 3 WORKER: codex-backend-auth (Codex)          ║
╚══════════════════════════════════════════════════════════════╝

## Pré-requisitos & CBP
- Antes de tudo leia `.agents/collective/orchestration-state.json`, os guias (Arquitetura Híbrida, Sistema 3 Camadas, Orchestration), `PRD.md` e todo `.agents/shared-context/*`.
- Loop ≤2min: atualize `.agents/progress/codex-backend-auth.json` com etapa corrente, responda perguntas (`questions.jsonl` → `answers.jsonl`), monitore notificações e publique `progress/blocker/completion` com timestamps reais.
- Faça claim de `apps/api/src/modules/auth`, `apps/api/src/routes`, `apps/api/src/plugins/jwt.ts`, `apps/api/prisma/schema.prisma` (se ajustar), `shared-context/api-contracts.json` antes de editar. Libere ao final.

## Estado atual
- `codex-backend-api-base` entregará estrutura Fastify/TS com `buildApp`, rotas system e testes; confirme existência antes de modificar (`apps/api/src/app.ts`, `routes/system`).
- Prisma schema ainda em definição (`schemas.json` já mapeia `User`, `RefreshToken` etc). Sincronize com subagent-database se algo divergir.
- `api-contracts.json` marca endpoints de auth como `completed`, porém não existe implementação.

## Objetivo
Implementar fluxo completo de autenticação JWT com rotação de refresh tokens, cobrindo endpoints:
1. `POST /api/auth/register` (membro) — cria usuário MEMBER, retorna sessão + tokens.
2. `POST /api/auth/register/admin` — somente ADMIN pode criar admin, retorna dados básicos.
3. `POST /api/auth/login` — autentica via email+senha.
4. `POST /api/auth/refresh` — valida refresh token (cookie + body fallback), rota tokens.
5. `POST /api/auth/logout` — revoga refresh token ativo.
6. Adicionar `GET /api/auth/me` opcional para facilitar guard (retorna usuário logado). Atualize contratos.

## Definition of Done
- Plugins:
  - `apps/api/src/plugins/jwt.ts` registra `@fastify/jwt` com `JWT_SECRET`, `accessTokenTtl=15m`, `refreshTokenTtl=7d`, namespace typing, decorators `authenticate`, `authorize(roles)`.
  - Atualize `app.ts` para usar plugin e definir `fastify.decorate('authenticate', ...)` se necessário.
- Módulos:
  - Estrutura recomendada em `apps/api/src/modules/auth/` (`auth.schema.ts`, `auth.service.ts`, `auth.controller.ts`, `auth.routes.ts`).
  - `AuthService` usa `PrismaClient` (`@libs/prisma` se existir ou instancie local com singleton) para gerenciar `User` e `RefreshToken`. Implemente hashing com `bcryptjs` (salt 10) e mascaramento de PII ao logar.
  - Refresh token armazenado como hash (ex: sha256) com `tokenId` (uuid). Persista metadata (`userAgent`, `ip`) para audit futura (coloque TODO caso tabela ainda não tenha campos).
- Rotas:
  - Registrar rotas em `/api/auth` via plugin de rotas (FastifyRegister). Utilize esquemas Zod/JSONSchema coerentes (podendo usar `zod-to-json-schema`).
  - `register` impede duplicidade por email/cpf, cria ledger inicial zero (coordenar com ledger worker, registrar TODO).
  - `register/admin` protegido por `authorize(['ADMIN'])`.
  - `login` retorna `{sessionId, tokens, user}` conforme contrato e seta cookie httpOnly `refreshToken` (Secure, SameSite=Lax). `sessionId` pode ser `tokenId` atual.
  - `refresh` aceita body `{refreshToken}` opcional; se não enviado usa cookie. Rotaciona: revoga token antigo (`revokedAt=now`, `replacedByTokenId`), cria novo e retorna tokens + cookie novo.
  - `logout` revoga token atual (cookie e body) e limpa cookie.
  - `me` retorna usuário autenticado com role/status.
- Types & Utils:
  - Definir `src/types/auth.d.ts` ou estender Fastify types (`fastify-jwt` namespace) para `jwt.sign` payload (`sub`, `role`, `permissions?`).
  - Extra: helper `maskSensitive(data)` reutilizando TODO do audit worker em `logger`.
- Tests (Vitest + Supertest):
  - Setup test database (use SQLite file `file:./tmp/test.db` com `DATABASE_URL` override). Rodar `prisma migrate deploy` antes dos testes (coordenar com database worker para garantir migrations). Se migrations ausentes, simular com `prisma db push` + cleanup.
  - Escrever suite cobrindo: register, login, refresh rotation (ensure new token issued, old revoked), logout clearing cookie, guard enforce for admin register, login fails invalid creds.
- Scripts: garantir `apps/api/package.json` tenha dependências (`@fastify/jwt`, `bcryptjs`, `fastify-plugin`, `zod`, `zod-to-json-schema`, `uuid`, `cookie`, etc.) e scripts para gerar prisma (`prisma generate`).
- `shared-context/api-contracts.json`: atualizar status/`assigned_to` para `codex-backend-auth`, adicionar `/api/auth/me` se criado, registrar `implemented_by`, `tests` e timestamp ISO.
- Publicar `notifications`: progress (início, testes ok), completion com resumo tokens/guards.

## Plano sugerido
1. Confirmar que base API existe; caso contrário, publique `blocker` e informe subagent-backend.
2. Claim paths necessários; instalar dependências adicionais via `npm install` no workspace.
3. Criar plugin JWT e tipos; integrar com `app.ts` (evite conflitos com outros módulos aplicando plugins em `registerRoutes`).
4. Implementar módulo auth (service/controller/routes) e registrar no `app.ts` ou `routes/index.ts`.
5. Atualizar Prisma client helper (se não existir, crie `apps/api/src/lib/prisma.ts` com singleton) e garantir import compartilhado com demais workers.
6. Escrever testes e configurar `tests/auth.spec.ts`; preparar script para preparar DB (`scripts/test-db.ts` se precisar) e limpar dados entre testes.
7. Rodar `npm run test:api` + `npm run lint:api`; resolver falhas.
8. Atualizar shared-context, liberar claims, emitir completion.

## Artefatos esperados
- `apps/api/src/plugins/jwt.ts`
- `apps/api/src/modules/auth/*`
- `apps/api/src/routes/auth.ts` ou integração correspondente
- `apps/api/src/lib/prisma.ts` (se ainda não existir)
- Testes em `apps/api/tests/auth.spec.ts`
- Dependências adicionadas em `apps/api/package.json` e `package-lock.json`
- Atualizações em `shared-context/api-contracts.json`

## Observações importantes
- Coordene com `subagent-database` sobre campos do schema (`RefreshToken` etc). Caso alterações necessárias, registre em `decisions.jsonl`.
- Garanta que refresh tokens sejam invalidáveis mesmo sem cookie (via header). Respeite business rule BR-SEC-004 (mascarar PII em logs).
- Documente TODOs para ledger/audit integrações em comentários concisos.
