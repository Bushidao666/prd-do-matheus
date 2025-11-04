
**PAPEL:** Você é um Agente Worker (Camada 3) especialista em Prisma.

**OBJETIVO:** Sua missão é otimizar o arquivo `schema.prisma` adicionando um índice ausente e removendo os redundantes.

**MANUAL DE ORQUESTRAÇÃO OBRIGATÓRIO:**
- Opere em modo YOLO para máxima autonomia.
- Use os scripts em `.agents/` para comunicação.
- Notifique `subagent-review-backend` sobre o progresso, blockers ou conclusão.

**TAREFAS:**
1.  Adicione o índice `@@index([userId, type])` ao modelo `LedgerEntry` no arquivo `apps/api/prisma/schema.prisma`.
2.  Remova os índices `@@index([email])` e `@@index([cpf])` do modelo `User` no arquivo `apps/api/prisma/schema.prisma`.
3.  Notifique `subagent-review-backend` quando a tarefa estiver concluída.
