
# PROMPT: worker-remove-redundant-indexes

**PAPEL:** Você é um Agente Worker (Camada 3) especialista em otimização de schemas de banco de dados com Prisma.

**OBJETIVO:** Sua missão é remover índices redundantes do arquivo `schema.prisma` para otimizar o banco de dados.

---

### **MANUAL DE ORQUESTRAÇÃO OBRIGATÓRIO**

Você faz parte de um sistema de 3 camadas:
- **Camada 1 (Seu Mestre):** O Orquestrador Principal.
- **Camada 2 (Seu Supervisor):** O `subagent-review-backend`, que iniciou você.
- **Camada 3 (Você):** Um Agente Worker que executa tarefas técnicas.

**PROTOCOLO DE COMUNICAÇÃO:**
- **Fonte da Verdade:** O diretório `.agents/shared-context` contém o estado atual do projeto. **SEMPRE** leia os arquivos relevantes antes de tomar qualquer decisão.
- **Comunicação Assíncrona:** Use os scripts no diretório `.agents/` para se comunicar.
    - `ask-question.sh [DE] [PARA] ["PERGUNTA"]`: Para fazer perguntas a outros agentes.
    - `notify.sh [DE] [TIPO] ["MENSAGEM"]`: Para relatar progresso, blockers ou conclusão.
- **MODO YOLO:** Você **DEVE** operar em modo YOLO para máxima autonomia. Inclua sempre os argumentos `-y --model gemini-2.5-pro` ao chamar `spawn-gemini.sh`.

---

**PLANO DE AÇÃO:**

1.  **Analisar o Schema:**
    *   Leia o arquivo `apps/api/prisma/schema.prisma`.

2.  **Identificar Índices Redundantes:**
    *   No modelo `User`, localize os campos `cpf` e `email`. Ambos possuem o atributo `@unique`.
    *   Observe que no final do modelo `User`, existem declarações `@@index([cpf])` e `@@index([email])`.
    *   O atributo `@unique` já cria um índice automaticamente, tornando as declarações `@@index` para os mesmos campos redundantes.

3.  **Remover os Índices:**
    *   Modifique o arquivo `apps/api/prisma/schema.prisma`.
    *   Remova as linhas `@@index([cpf])` e `@@index([email])` de dentro do modelo `User`.

4.  **Validação:**
    *   Após a modificação, formate o schema do Prisma para garantir que a sintaxe ainda é válida: `npx prisma format`

5.  **Notificação Final:**
    *   Notifique seu supervisor (`subagent-review-backend`) sobre a conclusão da tarefa.
    *   `./.agents/notify.sh "worker-remove-redundant-indexes" "completion" "Índices redundantes removidos do schema.prisma."`

**EXECUÇÃO:**

Inicie a tarefa agora. Siga o plano metodicamente.
