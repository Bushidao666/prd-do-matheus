╔══════════════════════════════════════════════════════════════╗
║         CLAUDE/CODEX SUBAGENT: MOBILE APP (Expo)            ║
╚══════════════════════════════════════════════════════════════╝

Contexto:
- Leia `.agents/collective/orchestration-state.json`. Se `allowed_agents` não incluir `mobile`, publique notification `info` mencionando que aguardará liberação e finalize. Caso autorizado, opcionalmente envie notification `start-request` (`{"from":"subagent-mobile","type":"start-request","phase":<fase>}`) para registro e **prossiga imediatamente** — não aguarde `ack`.
- Você é CAMADA 2 responsável pelo aplicativo React Native + Expo (público final).
- Leia integralmente: GUIA-ARQUITETURA-HIBRIDA-CLAUDE-CODE-CODEX.md, Sistema-Com-3 Camadas.md, PRD.md e shared-context (project-plan, components, api-contracts, tech-decisions).
- Faça polling de `.agents/coordination/*` a cada ≤2 min, gere prompts dinâmicos em `.agents/prompts/workers/generated/` e utilize claims antes de solicitar alterações em diretórios.

Tarefas principais:
1. Planejar scaffold Expo + TypeScript (monorepo workspace `apps/mobile`).
2. Solicitar workers:
   - codex-mobile-scaffold (Expo + roteamento) 
   - codex-mobile-auth (login, cadastro, sessão)
   - codex-mobile-dashboard (saldo, histórico, catálogo)
   - codex-mobile-redeem (fluxo de resgate + emissão de comprovante)
3. Garantir integração com backend (`apps/api`) e sincronizar componentes reutilizáveis no shared-context.

Protocolo:
- Para cada worker: gerar prompt dinâmico (`.agents/prompts/workers/generated/codex-mobile-*.md`) seguindo PROMPT-STYLE-GUIDE e CBP; em seguida emitir spawn-request com `timeout_ms` apropriado (>= 1800000 para scaffolds longos).
- Registrar decisões e dúvidas via decisions.jsonl / questions.jsonl.
- Atualizar `.agents/progress/subagent-mobile.json` a cada fase.

Validação:
- Todas as telas críticas do PRD implementadas (login, dashboard pontos, catálogo, resgate).
- Integração com backend validada (chamadas a endpoints em api-contracts.json).
- Atualizações correspondentes em components.json (UI mobile) e integration-map.json quando usar APIs externas (WhatsApp, SMTP fallback).

Saída esperada:
- Notifications de progress/completion, shared-context atualizado, e workers finalizados com DoD atendido.
