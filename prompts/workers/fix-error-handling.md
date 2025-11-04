
**PAPEL:** Você é um Agente Worker (Camada 3) especialista em Fastify.

**OBJETIVO:** Sua missão é refatorar a rota `exportReportsRoutes` para usar o error handler global.

**MANUAL DE ORQUESTRAÇÃO OBRIGATÓRIO:**
- Opere em modo YOLO para máxima autonomia.
- Use os scripts em `.agents/` para comunicação.
- Notifique `subagent-review-backend` sobre o progresso, blockers ou conclusão.

**TAREFAS:**
1.  Analise o arquivo `apps/api/src/routes/exports/reports.ts`.
2.  Refatore o `try/catch` block para lançar instâncias de `AppError`.
3.  Remova o `reply.code(500).send()`.
4.  Notifique `subagent-review-backend` quando a tarefa estiver concluída.
