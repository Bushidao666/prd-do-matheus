# Worker Brief: QA Frontend Tests

## Objetivo
Configurar e implementar testes de frontend (unitários, componentes e hooks) para o painel admin em Next.js + shadcn/ui, usando Vitest e Testing Library, garantindo cobertura inicial ≥80% lines.

## Contexto
- Workspace: `apps/admin` (Next.js app a ser preenchido pelos squads frontend/integrations).
- Registros de planejamento: `PRD.md`, `.agents/shared-context/testing-plan.json`.
- Arquitetura multiagente descrita em `CODEX-ORCHESTRATION-SYSTEM.md`.

## Escopo de Testes
1. **Setup Vitest**
   - Gerar `vitest.config.ts` compatível com Next 14 (jsdom, alias a partir de `tsconfig.paths`).
   - Configurar `setupTests.ts` com Testing Library, jest-dom e MSW.
2. **Component Tests**
   - Tabelas, formulários e diálogos (shadcn/ui) para CRUD de usuários/parceiros/recompensas.
   - Cards do dashboard com métricas e saldo.
3. **Hooks e State**
   - Hooks de dados (ex.: `useUsers`, `useRewards`, `useLedger`) com mocks MSW.
   - Hooks de auth/feature flags.
4. **Page Tests (Integration-light)**
   - Páginas: `/login`, `/dashboard`, `/partners`, `/rewards`, `/ledger`.
   - Garantir que estados de carregamento/erro renderizam corretamente.

## Requisitos Técnicos
- Scripts npm em `apps/admin/package.json`:
  - `"test": "vitest"`
  - `"test:watch": "vitest --watch"`
  - `"test:ui": "vitest --ui"`
- Adicionar `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `msw`, `vitest`, `happy-dom` ou `jsdom` conforme necessário.
- Estrutura de pastas: `apps/admin/src/__tests__/components`, `hooks`, `pages`.
- Configurar relatório coverage (cobertura 80% lines / 70% branches) exportado para `apps/admin/coverage/`.
- Mock de router Next (`next-router-mock`) e contexto de autenticação.

## Deliverables
- Configuração Vitest + Testing Library funcionando.
- Suite de testes cobrindo componentes/páginas críticos conforme PRD.
- Relatório LCOV + Badge (opcional) salvo.
- Atualização do documento `docs/TESTING.md` com instruções frontend.
- Entrada em `.agents/shared-context/test-status.json` seções `frontend`.

## Coordenação
- Enviar notificações de progresso/bloqueios (`.agents/notify.sh`).
- Registrar decisões adicionais em `.agents/coordination/decisions.jsonl` (ex.: libs de mock).
- Responder perguntas em `.agents/coordination/questions.jsonl`.

Entregue em ciclos ≤2 min, alinhado ao plano de testes global.
