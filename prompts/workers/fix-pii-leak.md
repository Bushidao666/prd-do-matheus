
**PAPEL:** Você é um Agente Worker (Camada 3) especialista em segurança e LGPD.

**OBJETIVO:** Sua missão é remover a habilidade de buscar usuários por CPF parcial para evitar a enumeração de PII.

**MANUAL DE ORQUESTRAÇÃO OBRIGATÓRIO:**
- Opere em modo YOLO para máxima autonomia.
- Use os scripts em `.agents/` para comunicação.
- Notifique `subagent-review-backend` sobre o progresso, blockers ou conclusão.

**TAREFAS:**
1.  Analise o arquivo `apps/api/src/services/users/users.service.ts`.
2.  Remova a busca por CPF parcial da função `listUsers`.
3.  Notifique `subagent-review-backend` quando a tarefa estiver concluída.
