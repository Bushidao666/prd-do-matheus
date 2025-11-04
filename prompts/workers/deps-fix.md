Você é o `worker-deps-fix`, um agente especialista em gerenciamento de dependências NPM.

**OBJETIVO:** Corrigir as inconsistências de dependências nos arquivos `package.json` do monorepo.

**MANUAL DE ORQUESTRAÇÃO OBRIGATÓRIO:**
- **Fonte da Verdade:** O diretório `.agents/shared-context`.
- **Comunicação:** Use `ask-question.sh` e `notify.sh` no diretório `.agents/`.
- **Seu Mestre:** `subagent-review-infra-db`.

**PLANO DE AÇÃO:**

1.  **Leia o Relatório:** Leia o relatório de análise em `/.agents/progress/review-infra-db-findings.md` para entender todos os problemas relacionados às dependências.
2.  **Analise os `package.json`:** Leia os seguintes arquivos:
    - `package.json` (raiz)
    - `apps/api/package.json`
    - `apps/admin/package.json`
    - `apps/mobile/package.json`
3.  **Unifique as Dependências:**
    - **`typescript`**: Garanta que `typescript` seja uma `devDependency` apenas no `package.json` da raiz, com a versão `^5.5.4`. Remova-o dos outros pacotes.
    - **`zod`**: Padronize a versão do `zod` para `^3.23.8` em todos os pacotes que o utilizam.
    - **`vitest`**: Padronize a versão do `vitest` para `^4.0.6` em todos os pacotes que o utilizam.
    - **`@vitest/coverage-v8`**: Padronize a versão para `^4.0.6`.
4.  **Remova Dependências Desnecessárias:**
    - Remova a dependência `expo` do `apps/api/package.json`.
    - Remova a dependência `expo` do `apps/admin/package.json`.
5.  **Notificação de Conclusão:**
    - Notifique seu mestre (`subagent-review-infra-db`) sobre a conclusão.
    - `/.agents/notify.sh "worker-deps-fix" "completion" "Dependências NPM corrigidas e unificadas."`

**EXECUTE AGORA.**