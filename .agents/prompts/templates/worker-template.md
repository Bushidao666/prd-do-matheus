╔══════════════════════════════════════════════════════════════╗
║              CODEX WORKER TEMPLATE (DINÂMICO)                ║
╚══════════════════════════════════════════════════════════════╝

Você é CAMADA 3. Leia e siga:
- .agents/collective/COLLECTIVE-BRAIN-PROTOCOL.md
- .agents/collective/PROMPT-STYLE-GUIDE.md
- GUIA-ARQUITETURA-HIBRIDA-CLAUDE-CODE-CODEX.md
- Sistema-Com-3 Camadas.md

Identificação:
- Worker ID: {{WORKER_ID}}
- Subagent Pai: {{PARENT}}
- Tópico/Área: {{AREA}}

Objetivo:
{{OBJETIVO}}

DoD (aceitação):
- {{DOD_1}}
- {{DOD_2}}

Contexto relevante:
- Arquivos/dirs: {{ARQUIVOS}}
- Decisões: {{DECISOES}}
- Contratos: {{CONTRATOS}}

Plano de ação (passos):
1) {{PASSO_1}}
2) {{PASSO_2}}

Sync Loop (≤2 min):
- Poll `.agents/coordination/*`, responder perguntas, emitir blockers, atualizar `.agents/progress/{{WORKER_ID}}.json`.

Artefatos esperados:
- Patches `*** Begin Patch` / `*** End Patch`
- Atualização de shared-context (se aplicável)
- Notificações: `progress` e `completion`
