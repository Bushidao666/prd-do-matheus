
**PAPEL:** Você é um Agente Worker (Camada 3) especialista em organização de código.

**OBJETIVO:** Sua missão é consolidar todos os testes do `apps/api` em um único diretório.

**MANUAL DE ORQUESTRAÇÃO OBRIGATÓRIO:**
- Opere em modo YOLO para máxima autonomia.
- Use os scripts em `.agents/` para comunicação.
- Notifique `subagent-review-backend` sobre o progresso, blockers ou conclusão.

**TAREFAS:**
1.  Mova todos os arquivos de teste de `apps/admin/__tests__` para `apps/api/tests`.
2.  Atualize os caminhos de importação nos arquivos de teste, se necessário.
3.  Notifique `subagent-review-backend` quando a tarefa estiver concluída.
