# Arquitetura do Sistema

## Visão Geral

Sistema de fidelidade sustentável baseado em pontos e resgates, desenvolvido como monorepo npm workspaces.

## Estrutura do Monorepo

```
.
├── apps/
│   ├── api/          # Backend API (Fastify + Prisma)
│   ├── admin/        # Painel administrativo (Next.js 14 + shadcn/ui)
│   └── mobile/       # App mobile (Expo/React Native)
├── libs/             # Bibliotecas compartilhadas
├── docs/             # Documentação do projeto
└── .agents/          # Sistema de orquestração multiagente
```

## Workspaces

### apps/api
- **Tecnologia**: Fastify, Prisma ORM, PostgreSQL
- **Responsabilidade**: API REST com autenticação JWT, CRUD de entidades, ledger de pontos
- **Porta**: 3000 (padrão)

### apps/admin
- **Tecnologia**: Next.js 14 (App Router), shadcn/ui, TanStack Query
- **Responsabilidade**: Interface administrativa para gestão de membros, prêmios, importação de dados
- **Porta**: 3001 (padrão)

### apps/mobile
- **Tecnologia**: Expo (React Native), Expo Router
- **Responsabilidade**: App mobile para membros consultarem saldo, resgatarem prêmios
- **Porta**: Metro bundler

## Camadas e Responsabilidades

### Backend (apps/api)
- **Auth**: Login, registro, JWT tokens
- **Members**: CRUD de membros
- **Rewards**: Catálogo de prêmios
- **Ledger**: Histórico de transações de pontos
- **Redemptions**: Processo de resgate com estado (pending → approved → dispatched → delivered)
- **Dispatch**: Integração WhatsApp e SMTP para notificações

### Frontend Admin (apps/admin)
- **Dashboard**: Visão geral do programa
- **Membros**: Listagem, detalhes, importação CSV
- **Prêmios**: Gerenciamento de catálogo
- **Resgates**: Aprovação e acompanhamento

### Mobile (apps/mobile)
- **Home**: Saldo de pontos e últimas transações
- **Catálogo**: Listagem de prêmios disponíveis
- **Resgate**: Fluxo de solicitação de resgate
- **Perfil**: Dados do membro

## Fluxo de Dados

1. **Acúmulo de Pontos**: Admin importa planilha → API processa → Ledger registra créditos
2. **Resgate**: Membro solicita via mobile → API cria redemption (pending) → Admin aprova → Dispatch notifica → Estado atualizado
3. **Autenticação**: Login via API → JWT token → Middleware valida em todas as requisições

## Integrações

- **PostgreSQL**: Banco de dados principal (Prisma)
- **WhatsApp Business API**: Envio de notificações de resgate
- **SMTP**: Fallback para notificações por email
- **Supabase** (opcional): Storage para uploads e autenticação adicional

## Decisões Técnicas

Ver `.agents/shared-context/tech-decisions.json` para decisões registradas durante o desenvolvimento.

## Próximos Passos

1. Database: Schemas Prisma para todas as entidades
2. Backend: Implementação dos módulos Auth, Members, Rewards, Ledger, Redemptions, Dispatch
3. Frontend Admin: Páginas de dashboard, membros, prêmios, resgates
4. Mobile: Telas de home, catálogo, resgate, perfil
5. Integrações: WhatsApp e SMTP setup
6. QA: Testes unitários e de integração

## Referências

- [PRD.md](../PRD.md): Product Requirements Document
- [GUIA-ARQUITETURA-HIBRIDA-CLAUDE-CODE-CODEX.md](../GUIA-ARQUITETURA-HIBRIDA-CLAUDE-CODE-CODEX.md): Arquitetura do sistema de agentes
- [Sistema-Com-3 Camadas.md](../Sistema-Com-3 Camadas.md): Camadas de orquestração
- [CODEX-ORCHESTRATION-SYSTEM.md](../CODEX-ORCHESTRATION-SYSTEM.md): Sistema de coordenação
