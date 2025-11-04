# Foundation Monorepo Scaffold

![Tests](https://github.com/[USERNAME]/[REPO]/workflows/Tests/badge.svg)
![Backend Coverage](https://img.shields.io/badge/backend%20coverage-95%25-brightgreen)
![Frontend Coverage](https://img.shields.io/badge/frontend%20coverage-4%25-yellow)
![Mobile Coverage](https://img.shields.io/badge/mobile%20coverage-45%25-orange)

Base inicial para o programa de fidelidade sustentável descrito em `PRD.md`. Este repositório fornece o esqueleto do monorepo em npm workspaces (API, Admin Web e Mobile) para que as próximas fases possam desenvolver o domínio com segurança.

## Status do Projeto

- ✅ **Backend API**: 75 testes, 95% coverage, todos passando
- ✅ **Frontend Admin**: 93 testes, ~4% coverage, todos passando
- ⚠️ **Mobile App**: 59 testes, ~45% coverage, configuração em andamento
- ✅ **Total**: **168 testes automatizados protegidos por CI/CD**

## Estrutura

- `apps/api`: workspace Node.js/TypeScript para a API Fastify + Prisma.
- `apps/admin`: workspace Next.js 14 (App Router) com shadcn/ui para painel administrativo.
- `apps/mobile`: workspace Expo/React Native para app mobile dos membros.
- `libs/`: bibliotecas compartilhadas entre workspaces.
- `docs/`: documentação técnica (ARCHITECTURE.md, .env-guide.md).
- `tsconfig.base.json`: configurações TypeScript compartilhadas.
- `.env.example`: variáveis de ambiente para desenvolvimento local.
- `.agents/`: infraestrutura multiagente utilizada pela orquestração em três camadas (ver guias no diretório raiz).

## Scripts Úteis

Executar no diretório raiz:

- `npm run dev:api` – roda o script de desenvolvimento do workspace `apps/api`.
- `npm run dev:admin` – dispara `next dev` em `apps/admin`.
- `npm run dev:mobile` – inicia Expo Metro bundler em `apps/mobile`.
- `npm run build:*`, `npm run lint:*`, `npm run test:*` – comandos delegados para cada workspace, prontos para serem implementados nas fases seguintes.

## Testes

### Executar Todos os Testes

```bash
# Backend (75 testes, 95% coverage)
cd apps/api && npm test

# Frontend (93 testes, ~4% coverage)
cd apps/admin && npm test

# Mobile (59 testes, em configuração)
cd apps/mobile && npm test
```

### CI/CD

Todos os testes rodam automaticamente em cada Pull Request. **Merges são bloqueados se testes falharem**.

- Backend e Frontend: bloqueiam merge se falharem
- Mobile: não bloqueia merge (configuração em andamento)

Ver [.github/workflows/README.md](.github/workflows/README.md) para detalhes completos.

## Próximos Passos

1. Ler `GUIA-ARQUITETURA-HIBRIDA-CLAUDE-CODE-CODEX.md`, `Sistema-Com-3 Camadas.md`, `PRD.md` e `.agents/shared-context/project-plan.json` antes de assumir novas entregas.
2. Adicionar ferramentas de qualidade (lint, testes, formatadores) conforme as decisões forem sendo registradas em `.agents/shared-context/tech-decisions.json`.
3. Implementar a API (Phase 1) e o frontend (Phase 3) respeitando o plano do projeto e mantendo o shared context sincronizado.

Registre qualquer conclusão relevante via `.agents/notify.sh` para manter a orquestração alinhada.
# prd-do-matheus
