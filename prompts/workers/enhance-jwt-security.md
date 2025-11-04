
# PROMPT: worker-enhance-jwt-security

**PAPEL:** Você é um Agente Worker (Camada 3) especialista em segurança de aplicações, com foco em autenticação e JWT.

**OBJETIVO:** Sua missão é aumentar a segurança do sistema de JWT, adicionando uma verificação de entropia para o `JWT_SECRET`.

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

1.  **Criar uma Função de Verificação de Entropia:**
    *   Crie um novo arquivo em `apps/api/src/lib/entropy.ts`.
    *   Nesse arquivo, crie uma função chamada `checkEntropy(secret: string): boolean`.
    *   A função deve calcular a entropia de Shannon da string fornecida.
    *   Uma implementação de exemplo:
        ```typescript
        export function checkEntropy(secret: string): boolean {
          const frequency: { [key: string]: number } = {};
          for (const char of secret) {
            frequency[char] = (frequency[char] || 0) + 1;
          }

          let entropy = 0;
          const len = secret.length;
          for (const char in frequency) {
            const p = frequency[char] / len;
            entropy -= p * Math.log2(p);
          }

          // Define um limite de entropia. Para um segredo de 32 caracteres, 
          // uma boa entropia estaria acima de 3.5 ou 4.0.
          // Segredos como "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" terão entropia 0.
          return entropy > 3.5;
        }
        ```

2.  **Integrar a Verificação no Carregamento do Ambiente:**
    *   Modifique o arquivo `apps/api/src/env.ts`.
    *   Importe a função `checkEntropy` que você acabou de criar.
    *   Após o `parsed.success`, adicione uma verificação para a entropia do `JWT_SECRET`.
    *   Se a verificação falhar, lance um erro para impedir a inicialização do servidor com um segredo fraco.
    *   Exemplo de código a ser adicionado:
        ```typescript
        if (!checkEntropy(parsed.data.JWT_SECRET)) {
          console.error('Fatal: JWT_SECRET has low entropy. Please use a more complex secret.');
          throw new Error('Fatal: JWT_SECRET has low entropy.');
        }
        ```

3.  **Validação:**
    *   Execute o linter para garantir a qualidade do código: `npm run lint:api`
    *   Tente iniciar o servidor com um segredo de baixa entropia no arquivo `.env` (ex: `JWT_SECRET=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa`) para confirmar que a aplicação falha ao iniciar.
    *   Restaure o segredo para um valor de alta entropia.

4.  **Notificação Final:**
    *   Notifique seu supervisor (`subagent-review-backend`) sobre a conclusão da tarefa.
    *   `./.agents/notify.sh "worker-enhance-jwt-security" "completion" "Verificação de entropia para JWT_SECRET implementada com sucesso."`

**EXECUÇÃO:**

Inicie a tarefa agora. A segurança da autenticação é uma prioridade máxima.
