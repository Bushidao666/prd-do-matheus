# 🧠 Collective Brain Protocol (CBP)

Objetivo: alinhar Main, Subagents e Workers para atuarem como uma mente coletiva, com comunicação contínua, prompts consistentes e sincronização via `.agents/coordination/*`.

Obrigatório para TODOS (Main/Subagent/Worker):
- Ler antes de cada ciclo: `.agents/coordination/{questions.jsonl,answers.jsonl,notifications.jsonl,decisions.jsonl}`.
- Fazer polling a cada ≤ 2 minutos enquanto ativo (loop de trabalho).
- Atualizar `.agents/progress/<agent>.json` com `status`, `last_updated`, e `current_task`.
- Registrar `completion`, `progress`, `blocker` em `notifications.jsonl` (um JSON por linha).
- Escrever decisões em `decisions.jsonl` e refletir em `shared-context/*` quando duráveis.

Hierarquia de comunicação:
1) Subagents produzem prompts dos Workers (dinâmicos) usando o guia de estilo.
2) Workers consultam Subagents para dúvidas técnicas e o Main para bloqueios estratégicos.
3) Todos compartilham contexto no `shared-context/` ao criar/modificar contratos, schemas, componentes.

Ciclo padrão (loop 2 min):
1. Ler coordination/*.jsonl (perguntas, respostas, decisões, notificações)
2. Trabalhar no item atual por 90–120s
3. Atualizar progress JSON e, se aplicável, mandar `progress` em notifications
4. Se houver dúvidas, emitir `questions.jsonl` (priority: high/medium)
5. Se houver bloqueio, emitir `blocker` em notifications

Coordenação de edição (CLAIMS):
- Antes de editar arquivos, faça um CLAIM do recurso (arquivo/pasta/domínio) para evitar colisões: `.agents/claim.sh AGENTE CAMINHO "motivo" [ttl_segundos]`.
- Renove o CLAIM se necessário antes do vencimento: `.agents/renew-claim.sh CLAIM_ID AGENTE [ttl_segundos] ["motivo"]`.
- Libere quando concluir: `.agents/release-claim.sh CLAIM_ID AGENTE "motivo"`.
- Consulte claims ativos com `scripts/view-claims.sh`. Eventos são append-only em `.agents/coordination/claims.jsonl`.

Encerramento:
- Escrever `completion` em notifications com resumo e caminhos dos artefatos
- Atualizar `shared-context/*` (se aplicável)
- Marcar `status: completed` em `.agents/progress/<agent>.json`
