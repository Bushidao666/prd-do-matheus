# Worker: codex-foundation-readme

## Contexto
- README atual menciona workspaces `apps/api` e `apps/web`, mas o monorepo já utiliza `apps/api`, `apps/admin` (Next.js) e `apps/mobile` (Expo). Precisa refletir o PRD e a arquitetura de 3 camadas dos agentes.
- Diretório `docs/` será criado pelo worker de monorepo; este worker deve produzir `docs/ARCHITECTURE.md` com visão geral.

## Objetivo
Atualizar a documentação inicial para refletir a fundação atual do projeto, orientar as próximas fases e centralizar referências ao PRD e aos guias de orquestração.

## Tarefas
1. Fazer claim de `README.md` e `docs/ARCHITECTURE.md` antes de editar/criar.
2. Atualizar o `README.md` com seções mínimas:
   - Descrição do projeto (programa de fidelidade sustentável) referenciando `PRD.md`.
  - Estrutura do monorepo destacando `apps/api`, `apps/admin`, `apps/mobile`, `libs/`, `docs/` e `.agents/`.
   - Passos de setup (Node 22+, `npm install`, como usar `.env.example`).
   - Comandos principais (`npm run dev:*`, `build:*`, `lint:*`, `test:*`).
   - Guia rápido sobre a orquestração multiagente (apontar para guias em `.agents/collective/`).
   - Próximos passos alinhados ao `project-plan` (Phase 1 em diante).
3. Criar `docs/ARCHITECTURE.md` com uma visão resumida contendo:
   - Sumário da arquitetura planejada (API Fastify + Prisma, Next.js admin, Expo mobile).
   - Notas sobre integrações (planilhas, WhatsApp, SMTP) e regras de negócio chave (R1–R6 do PRD).
   - Referência aos arquivos importantes do shared-context.
   - Diagrama mermaid simples mostrando camadas Usuário ↔ Admin ↔ API ↔ Banco/Integrações.
4. Manter documentação em português, seguindo estilo conciso.
5. Atualizar `.agents/progress/codex-foundation-readme.json` durante o trabalho (status e timestamps).
6. Emitir notificações `progress` e `completion` quando as atualizações forem concluídas.
7. Liberar claims ao finalizar.

## Restrições
- Não introduzir instruções de domínio além do planejado para phases futuras.
- Garantir que links sejam relativos (e.g., `PRD.md`).
- Manter Markdown em UTF-8, sem trailing spaces (exceto onde necessário).

## Entregáveis esperados
- `README.md` atualizado conforme itens acima.
- `docs/ARCHITECTURE.md` criado com visão geral e diagrama.
- Notificações registradas.
