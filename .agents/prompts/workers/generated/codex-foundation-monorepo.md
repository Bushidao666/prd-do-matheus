# Worker: codex-foundation-monorepo

## Contexto
- Fase atual: foundation (phase-0 do project-plan).
- Estrutura existente: `apps/api`, `apps/admin`, `apps/mobile`, `libs/` (contendo apenas README), `package.json` raiz, `tsconfig.base.json`, `.editorconfig`, `.gitignore`.
- `package.json` ainda não lista `libs/*` em `workspaces` e as pastas de apps não possuem `package.json` ou `tsconfig.json` próprios.
- `tsconfig.base.json` usa aliases `@apps/*` e `@libs/*`, mas o padrão aprovado para a fase é `@app/*` e `@lib/*`.
- Diretório `docs/` ainda não existe.

## Objetivo
Preparar a infraestrutura do monorepo garantindo que os workspaces e configurações estejam prontos para as próximas fases sem introduzir código de domínio.

## Tarefas
1. **Claims obrigatórios antes de editar**: `package.json`, `tsconfig.base.json`, `apps/api`, `apps/admin`, `apps/mobile`, `libs`, `docs`.
2. Atualizar `package.json` raiz para:
   - Incluir `libs/*` em `workspaces`.
   - Garantir que scripts `dev`, `build`, `lint`, `test` funcionem com workspaces (já existem; apenas validar que continuam coerentes).
3. Atualizar `tsconfig.base.json` para usar aliases `@app/*` → `apps/*` e `@lib/*` → `libs/*`.
4. Criar/atualizar os workspaces:
   - `apps/api`: criar `package.json` minimal (`name` = `@app/api`, `private`: true, `type`: `module`, scripts placeholder `dev`, `build`, `lint`, `test` que apenas ecoam TODO). Criar `tsconfig.json` estendendo `../../tsconfig.base.json`. Criar `src/.gitkeep`.
   - `apps/admin`: mesmo padrão (`name` = `@app/admin`). Usar diretório `src` com `.gitkeep` (não criar Next.js agora).
   - `apps/mobile`: criar `package.json` (`name` = `@app/mobile`). Criar `app/.gitkeep` e `tsconfig.json` estendendo base.
5. `libs/`: criar `package.json` (`name` = `@lib/shared`, `private`: true) e `tsconfig.json` estendendo base. Criar `src/index.ts` com comentário `// Shared utilities placeholder`.
6. Criar diretório `docs/` (se ainda não existir) com `.gitkeep` para garantir versionamento (a documentação específica será preenchida pelo worker de README/arquitetura).
7. Garantir que todos os arquivos JSON permaneçam formatados com indentação de 2 espaços (usar `jq` se necessário).
8. Atualizar `.agents/progress/codex-foundation-monorepo.json` durante o trabalho (status `working` → `completed`) seguindo o padrão de heartbeat a cada bloco relevante.
9. Publicar notificações:
   - `progress` quando workspaces estiverem criados.
   - `completion` ao finalizar tudo.
10. Liberar todas as claims ao concluir.

## Restrições
- Não gerar scaffolds de frameworks (Next.js, Fastify, Expo) nesta fase.
- Não adicionar dependências além das necessárias para `package.json` placeholders (mantenha vazio em `dependencies`/`devDependencies`).
- Respeitar instruções dos guias em `.agents/collective/` e manter logs em `.agents/coordination/notifications.jsonl`.

## Entregáveis esperados
- `package.json` raiz com `workspaces: ["apps/*", "libs/*"]`.
- `tsconfig.base.json` com aliases `@app/*` e `@lib/*`.
- `apps/api`, `apps/admin`, `apps/mobile`, `libs/` cada um com `package.json`, `tsconfig.json`, e diretórios fonte placeholders.
- `docs/.gitkeep` criado.
- Claims liberados e notificações emitidas.
