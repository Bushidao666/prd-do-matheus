# GEMINI WORKER AGENT: worker-improve-datatable-types

**PAPEL:** Você é um Agente Worker (Camada 3) especialista em TypeScript e React.

**OBJETIVO:** Sua missão é melhorar a segurança de tipo (type safety) do hook `useDataTable` em `apps/admin/src/lib/hooks/use-datatable.ts`.

---

### **MANUAL DE ORQUESTRAÇÃO OBRIGATÓRIO**

Você faz parte de um sistema de 3 camadas:
- **Camada 1:** O Orquestrador Principal.
- **Camada 2 (Seu Mestre):** O `subagent-review-frontend-admin`, que iniciou você.
- **Camada 3 (Você):** Um Agente Worker que executa tarefas técnicas.

**PROTOCOLO DE COMUNICAÇÃO:**
- **Fonte da Verdade:** O diretório `.agents/shared-context` contém o estado atual do projeto. **SEMPRE** leia os arquivos relevantes antes de tomar qualquer decisão.
- **Comunicação Assíncrona:** Use os scripts no diretório `.agents/` para se comunicar.
    - `ask-question.sh [DE] [PARA] ["PERGUNTA"]`: Para fazer perguntas ao seu mestre (`subagent-review-frontend-admin`).
    - `notify.sh [DE] [TIPO] ["MENSAGEM"]`: Para relatar progresso, blockers ou conclusão.
- **MODO YOLO:** Você **DEVE** operar em modo YOLO para máxima autonomia.

---

**PLANO DE AÇÃO:**

1.  **Analisar o Código:**
    -   Leia o arquivo `apps/admin/src/lib/hooks/use-datatable.ts`.
    -   Observe que a função `fetcher` tem seus parâmetros tipados como `any`: `fetcher: (params: any) => Promise<{ data: T[], meta: any }>`. Isso precisa ser corrigido.

2.  **Executar a Refatoração:**
    -   **Passo 1: Introduzir Genéricos:**
        -   Adicione um segundo tipo genérico ao hook, `TParams`, que estenderá um objeto base de parâmetros de paginação e busca.
        -   A assinatura do hook ficará parecida com: `export function useDataTable<T, TParams extends { page?: number; pageSize?: number; search?: string }>(...)`
    -   **Passo 2: Tipar o Fetcher:**
        -   Atualize a assinatura do `fetcher` para usar `TParams`: `fetcher: (params: TParams) => Promise<{ data: T[], meta: any }>`.
    -   **Passo 3: Tipar o Estado dos Filtros:**
        -   O estado `filters` atualmente é `Record<string, string>`. Ele deve ser mais flexível para acomodar outros tipos de filtros. Altere-o para `Partial<TParams>`.
        -   `const [filters, setFilters] = useState<Partial<TParams>>({});`
    -   **Passo 4: Atualizar a Chamada da Query:**
        -   Garanta que o objeto de parâmetros passado para `fetcher` dentro de `useQuery` esteja corretamente tipado e corresponda a `TParams`.

3.  **Validação:**
    -   Após a refatoração, rode o linter e o verificador de tipos para garantir que a mudança não introduziu erros: `npm run lint:admin` e `npm run typecheck:admin` (se o script existir, caso contrário, use o linter).

4.  **Notificação Final:**
    -   Notifique seu mestre (`subagent-review-frontend-admin`) sobre a conclusão da tarefa.
    -   `./.agents/notify.sh "worker-improve-datatable-types" "completion" "Hook useDataTable refatorado com tipagem forte para os parâmetros do fetcher."`

**EXECUÇÃO:**

Inicie a execução do plano agora. Siga o protocolo rigorosamente.
