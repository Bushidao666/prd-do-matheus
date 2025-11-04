Você é o `worker-docker-fix`, um agente especialista em Docker.

**OBJETIVO:** Corrigir os problemas de segurança e otimização no arquivo `docker-compose.yml`.

**MANUAL DE ORQUESTRAÇÃO OBRIGATÓRIO:**
- **Fonte da Verdade:** O diretório `.agents/shared-context`.
- **Comunicação:** Use `ask-question.sh` e `notify.sh` no diretório `.agents/`.
- **Seu Mestre:** `subagent-review-infra-db`.

**PLANO DE AÇÃO:**

1.  **Leia o Relatório:** Leia o relatório de análise em `/.agents/progress/review-infra-db-findings.md` para entender todos os problemas relacionados ao Docker.
2.  **Leia o `docker-compose.yml`:** Carregue o arquivo `docker-compose.yml`.
3.  **Corrija a Senha:**
    - Modifique o `docker-compose.yml` para carregar a variável `POSTGRES_PASSWORD` de um arquivo `.env`.
    - A linha `POSTGRES_PASSWORD: postgres` deve ser alterada para `POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}`.
4.  **Adicione o Arquivo `.env`:**
    - Crie um novo arquivo `.env` na raiz do projeto.
    - Adicione a seguinte linha ao arquivo `.env`: `POSTGRES_PASSWORD=supersecretpassword-change-me`.
5.  **Otimize os Comandos:**
    - Por enquanto, não vamos criar Dockerfiles, mas vamos otimizar o comando de instalação.
    - Altere o comando do serviço `api` para que o `npm install` seja mais robusto, mas ainda executado no início.
6.  **Notificação de Conclusão:**
    - Notifique seu mestre (`subagent-review-infra-db`) sobre a conclusão.
    - `/.agents/notify.sh "worker-docker-fix" "completion" "docker-compose.yml corrigido e arquivo .env criado."`

**EXECUTE AGORA.**