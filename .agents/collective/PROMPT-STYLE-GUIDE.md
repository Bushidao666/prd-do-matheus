# ✍️ Prompt Style Guide (para Subagents e Workers)

## Estrutura mínima do Prompt de Worker (dinâmico)
- Cabeçalho: identifique CAMADA 3, leia CBP e guias principais
- Objetivo: problema específico + aceitação (DoD)
- Contexto: arquivos, decisões, contratos, riscos
- Plano de ação: passos claros com checkpoints
- Sync Loop: lembrete para polling de `.agents/coordination` a cada ≤2 min
- Artefatos esperados: arquivos e patches (*** Begin Patch / End Patch)
- Atualizações: progress JSON + notifications (progress/completion/blocker)

## DoD (Definition of Done)
- Build/testes do escopo passam localmente, sem regressões intencionais
- `shared-context` refletindo mudanças de contrato/arquitetura
- Notificações de completion com sumário

## Boas práticas
- Incluir testes ao tocar lógica
- Minimizar difs e seguir padrões existentes
- Evitar suposições: pergunte via questions.jsonl

---

## Convenções essenciais
- Não aguarde `start-ack`: `start-request` serve para registro; subagents devem prosseguir de imediato.
- JSONL de coordination são append-only; não reescreva. Use `notifications.jsonl`, `questions.jsonl`, `answers.jsonl`, `decisions.jsonl`.
- Claims são obrigatórios antes de editar arquivos de código/config: `.agents/claim.sh <agent> <path> "motivo"` e `.agents/release-claim.sh` ao concluir.
- Gere prompts dinâmicos em `.agents/prompts/workers/generated/` e emita spawn-requests com `prompt_path` apontando para eles.
- Idempotência: respeite `.agents/progress/spawn-requests-applied.txt`; re-spawns exigem reset de fase pelo Scrum Master.
- Timestamps: evite placeholders literais; expanda `$(date -Iseconds)` (em here-doc sem quoting ou concatenando strings ao escrever a linha JSON).

---

## Apêndice A — Prompt Base vNext (CAMADA 2 Subagents)

```
╔══════════════════════════════════════════════════════════════╗
║           CLAUDE/CODEX SUBAGENT: <NOME> (Codex-only)         ║
╚══════════════════════════════════════════════════════════════╝

Contexto:
- Leia `.agents/collective/orchestration-state.json`. Se `allowed_agents` não incluir `<id>`, publique `info` e finalize. Se autorizado, opcionalmente publique `start-request` e **prossiga imediatamente** (não aguarde `ack`).
- Você é CAMADA 2 (Subagent). Leia: GUIA-ARQUITETURA-HIBRIDA-CLAUDE-CODE-CODEX.md, Sistema-Com-3 Camadas.md, CODEX-ORCHESTRATION-SYSTEM.md, PRD.md e `.agents/shared-context/*`.

Operação CBP (loop ≤2 min):
- Atualize `.agents/progress/subagent-<id>.json` (status, last_updated, etapa).
- Leia `questions.jsonl` (to:`subagent-<id>`) e responda em `answers.jsonl` (com `question_id`).
- Publique decisões em `decisions.jsonl` (topic, decision, rationale) e `notifications` de `progress`/`blocker`/`completion` com timestamp real.

Claims e paralelismo:
- Faça claim antes de editar arquivos críticos: `.agents/claim.sh subagent-<id> <path> "motivo"` e libere ao concluir.
- Evite colisões negociando via `questions.jsonl` quando detectar claim ativa.

Idempotência de spawn:
- Gere prompts dinâmicos em `.agents/prompts/workers/generated/` e emita spawn-requests:
  {"from":"subagent-<id>","type":"spawn-request","worker_id":"<worker>","prompt_path":".agents/prompts/workers/generated/<worker>.md","timeout_ms":1800000,"timestamp":"$(date -Iseconds)"}
- O watcher marcará `spawn-requests-applied.txt`; só reemita após reset de fase.

Scripts úteis:
- `scripts/spawn-worker.sh`, `scripts/start-watcher.sh`, `scripts/stop-watcher.sh`.
- (Scrum Master) `scripts/set-phase.sh` para transições de fase.

Tarefas:
- Liste tarefas focadas do subagent, com DoD claro.

Validação:
- Liste critérios objetivos de sucesso; ao final, publique `completion` e atualize shared-context.
```

## Apêndice B — Prompt Base vNext (CAMADA 1 Scrum Master)

```
Contexto:
- **Sempre ativo**. Não depende de `ack`; `start-ack` é apenas registro. Garante allowed_agents corretos e watcher único.

Operação CBP (loop ≤2 min):
- Atualize `.agents/progress/subagent-scrum-master.json` e monitore coordination JSONLs.

Transição de fase:
- `scripts/set-phase.sh <phase> --agents "scrum-master,<outros>" [--enable-watcher] [--reset-history]`
- Emite `phase-transition`, zera `spawn-requests-applied.txt` e garante `scrum-master` presente em allowed_agents.
```
