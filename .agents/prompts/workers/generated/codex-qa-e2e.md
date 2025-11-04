# Worker Brief: QA E2E Tests

## Objetivo
Implantar suíte Playwright cobrindo fluxos críticos ponta a ponta (Admin + Usuário) com execução headless pronta para CI.

## Contexto
- Monorepo com apps `admin` (Next.js) e `mobile` (Expo) ainda em desenvolvimento; testes devem focar no fluxo web admin + APIs mockadas.
- PRD e plano de testes: `PRD.md`, `.agents/shared-context/testing-plan.json`.
- Orquestração: siga convenções em `CODEX-ORCHESTRATION-SYSTEM.md`.

## Escopo de Testes
1. **Setup**
   - Criar `playwright.config.ts` na raiz do monorepo (ou `tests/playwright/`).
   - Habilitar trace, screenshot on failure, vídeo opcional.
   - Scripts npm: `"test:e2e": "playwright test"`, `"test:e2e:headed": "playwright test --headed"`.
2. **Cenários Obrigatórios**
   - `auth.spec.ts`: Login admin, manipulação de sessão expirada.
   - `dashboard.spec.ts`: Visualização de métricas, verificação de saldo global.
   - `partners.spec.ts`: Cadastro de parceiro, upload de logo (mock).
   - `rewards.spec.ts`: Cadastro e resgate com verificação de saldo (Regra R2).
   - `import-export.spec.ts`: Importar planilha CSV e validar feedback.
   - `user-rescue.spec.ts`: Fluxo completo do usuário final (pode usar UI admin simulando resgate para gerar pedido .txt).
3. **Fixtures/Auxiliares**
   - `tests/e2e/fixtures/test-server.ts` para levantar API mock ou consumir servidor real quando disponível.
   - Seeds base via `scripts/seeds/test-seed.ts` (coordenar com backend).

## Requisitos Técnicos
- Configurar Playwright com browsers Chromium (default), habilitar `webServer` (Next.js app) assim que frontend fornecer scripts.
- Mocks de integrações externas (WhatsApp/e-mail) usando interceptors.
- Output de relatórios em `tests/e2e/playwright-report` e `tests/e2e/traces`.
- Automatizar `npx playwright install --with-deps` em setup CI.

## Deliverables
- Config Playwright completa + README em `tests/e2e/README.md` com comandos.
- Testes cobrindo cenários acima (podem usar placeholders ou TODOs guard rails, evitando falhas falsas até features ficarem prontas).
- Atualização do status compartilhado `.agents/shared-context/test-status.json` (campo `e2e`).
- Notificações progress/blocker/completion.

## Coordenação
- Solicitar ao backend seeds/dados via `.agents/ask-question.sh` se necessário.
- Registar claim antes de alterar `package.json` raiz ou scripts.
- Respect ciclo ≤2 min.

Boa sorte! Entenda o PRD e maximize confiabilidade end-to-end.
