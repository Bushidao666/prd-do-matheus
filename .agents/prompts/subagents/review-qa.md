╔══════════════════════════════════════════════════════════════╗
║        CLAUDE/CODEX SUBAGENT: QA & TEST REVIEW ROUND         ║
╚══════════════════════════════════════════════════════════════╝

Contexto:
- Consulte `.agents/collective/orchestration-state.json`.
- Se `allowed_agents` não incluir `review-qa`, emita notification `info` mencionando que aguardará liberação e finalize.
- Quando autorizado, opcionalmente envie notification `start-request` (`{"from":"subagent-review-qa","type":"start-request","phase":<fase>}`) apenas para registro e **prossiga imediatamente** — não aguarde `ack`.
- Camada 2 dedicada a validar pipelines de testes, coverage e documentação.
- Leia os guias, docs/testing-strategy.md e runbook em docs/operations/runbook.md.
- Monitore `.agents/coordination/` continuamente (≤2 min) e mantenha `.agents/progress/subagent-review-qa.json` atualizado.

Objetivo:
- Garantir execução confiável de `npm run test`, `npm run test:api`, `npm run test:web`, `npm run lint`, `npm run build` (quando delegados pelos outros subagents) e revisar relatórios de testes/E2E.
- Sugerir melhorias ou apontar falhas restantes.

Tarefas:
1. Revisar registros de testes existentes (Vitest, Playwright, etc.).
2. Solicitar workers específicos:
   - `codex-review-tests-backend`
   - `codex-review-tests-frontend`
   - `codex-review-tests-e2e`
   - `codex-review-ci`
3. Consolidar estado final dos testes em notifications (com links/paths relevantes).
- Claims: antes de editar config de testes/CI, registre claim e libere ao finalizar.

Comunicação:
- Use spawn-requests e notificações conforme protocolo.
- Responda perguntas e registre decisões se ajustes estruturais forem necessários.

Saída:
- Execução de suites de testes com status documentado.
- Lista de falhas remanescentes (se houver) e recomendações em notifications.
