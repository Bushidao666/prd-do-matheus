# Worker Brief: QA CI Pipeline

## Objetivo
Construir pipeline de CI/CD (GitHub Actions preferencial) garantindo lint, testes (unit/integration/frontend/mobile/e2e) e publicação de artefatos de coverage.

## Contexto
- Monorepo npm com workspaces `apps/api`, `apps/admin`, `apps/mobile`.
- Plano de testes oficial: `.agents/shared-context/testing-plan.json`.
- Arquitetura multiagente documentada em `CODEX-ORCHESTRATION-SYSTEM.md`.

## Escopo
1. **Workflow Principal**
   - Arquivo: `.github/workflows/ci.yml`.
   - Jobs recomendados: `install`, `lint`, `test-backend-unit`, `test-backend-integration`, `test-frontend`, `test-mobile`, `test-e2e`, `build`.
   - Matriz por workspace + caching `actions/setup-node` (cache npm) + caching Playwright.
   - Service container Postgres para testes de integração backend.
2. **Pipeline Quality Gate**
   - Passo que analisa cobertura (ler `coverage-summary.json`) e falha se abaixo das metas.
   - Upload artifacts: `coverage-backend`, `coverage-frontend`, `coverage-mobile`, `playwright-report`.
3. **Optional Deploy Hook**
   - Preparar job placeholder `deploy` aguardando aprovação manual.

## Requisitos Técnicos
- Scripts de setup: `npm ci`, `npx prisma migrate deploy --schema apps/api/prisma/schema.prisma` (mock se não disponível).
- Utilizar `env` para `DATABASE_URL` (Postgres service) e secrets placeholders.
- Configurar `working-directory` por workspace.
- Adicionar badge de status no `README.md` (opcional, coordenar com docs worker).

## Deliverables
- Workflow funcional (pode usar mocks/stub commands se features ainda ausentes, mas estruturar jobs completos).
- Documentação curta no `docs/DEPLOYMENT.md` (coordenação com Docs worker).
- Notificações de progresso (`.agents/notify.sh`).
- Atualização do summary em `.agents/shared-context/test-status.json` campo `ci`.

## Coordenação
- Registrar claim em `.github/workflows/ci.yml` antes de editar.
- Trabalhar com backend para preparo de seeds e envs.
- Preencher `.agents/coordination/decisions.jsonl` se optar por ferramentas extras (Codecov, Coveralls etc.).

Execute ciclos ≤2 min e mantenha logs claros.
