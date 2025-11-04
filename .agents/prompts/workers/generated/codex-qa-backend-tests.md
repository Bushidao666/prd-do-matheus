# Worker Brief: QA Backend Tests

## Objetivo
Implementar a suíte de testes de backend (unit e integration) para a API Fastify/Prisma do programa de fidelidade, garantindo cobertura mínima de 82% e aderência ao PRD.

## Contexto do Projeto
- Monorepo npm (`package.json` raiz) com workspace `apps/api`.
- Backlog atual ainda sem implementação; o worker deve preparar estrutura de testes alinhada ao futuro código base descrito no PRD.
- Arquivos de referência:
  - PRD geral: `PRD.md`
  - Plano de testes compartilhado: `.agents/shared-context/testing-plan.json`
  - Orquestração: `CODEX-ORCHESTRATION-SYSTEM.md`

## Escopo de Testes
1. **Unitários (Jest + ts-jest)**
   - Serviços de domínio: ledger de pontos, recompensas, parceiros, usuários.
   - Validadores (ex.: Zod) para rotas de autenticação/usuário/parceiro.
   - Utilitários de autenticação (hash/senhas, tokens JWT).
   - Repositórios Prisma com mocks (`@prisma/client-mock`).
2. **Integração (Jest + supertest)**
   - Healthcheck e versionamento `/api/health`, `/api/version`.
  - Fluxo completo `/api/auth/register`, `/api/auth/login`, refresh tokens.
   - CRUD de usuários/parceiros/recompensas.
   - Ledger (acúmulo/resgate) validando restrições de saldo (Regra R2).
   - Importação CSV/XLSX (mock Storage) e envio de pedidos (WhatsApp/E-mail) usando providers mockados (ex.: `nock`).

## Requisitos Técnicos
- Configurar `apps/api/jest.config.ts` com preset TypeScript + coverage thresholds (lines 82%, branches 75%).
- Estruturar pastas `apps/api/src/__tests__/` com subpastas `unit` e `integration`.
- Utilizar Prisma Test Environment (SQLite em memória ou container Postgres definido em CI). Providenciar utilitário `setupTestDB`.
- Incluir scripts npm:
  - `"test": "jest"`
  - `"test:unit": "jest --runTestsByPath src/__tests__/unit"`
  - `"test:integration": "jest --runTestsByPath src/__tests__/integration"`
  - Ajustar `package.json` raiz se necessário para expor `npm run test:api`.
- Criar fixtures/seeds mínimas em `apps/api/src/__tests__/fixtures/`.

## Deliverables
- Configuração Jest funcional (`jest.config.ts`, `tsconfig.test.json` se necessário).
- Testes unit/integration cobrindo fluxos descritos.
- Mock providers para WhatsApp/E-mail.
- Coverage report (LCOV) salvo em `apps/api/coverage/`.
- Atualização de `.agents/shared-context/test-status.json` com progresso backend.
- Notificações via `.agents/notify.sh` sobre início, progresso, bloqueios e conclusão.

## Critérios de Aceite
- `npm run test:api` passa localmente (mesmo que mocks/stubs sejam usados para código placeholder).
- Coverage >= 80% lines no placeholder; manter estrutura que suporte meta final 82%.
- Documentar comandos adicionais no draft `docs/TESTING.md`.

## Coordenação
- Registrar claim antes de editar arquivos críticos (`apps/api/package.json`, `.github/workflows/ci.yml`).
- Responder perguntas em `.agents/coordination/questions.jsonl` quando pingado.
- Atualizar `decisions.jsonl` se escolher libs adicionais.

Boa sorte! Siga o plano de testes e mantenha comunicação a cada ciclo ≤2 min.
