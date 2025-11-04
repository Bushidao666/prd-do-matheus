# Frontend Admin Review: Findings & Recommendations

## 1. Arquitetura e Estrutura de Arquivos

### 1.1. Duplicação de Hooks e Estrutura de Pastas Inconsistente

**Observação:** Existe um hook `use-debounce.ts` duplicado em `apps/admin/src/hooks` e `apps/admin/src/lib/hooks`. A pasta `src/hooks` parece ser redundante.

**Recomendação:**
-   **Worker 1: `refactor-file-structure`**
    -   Mover o conteúdo de `apps/admin/src/hooks` para `apps/admin/src/lib/hooks`.
    -   Remover a pasta `apps/admin/src/hooks`.
    -   Atualizar todas as importações para apontar para o novo local em `lib`.

## 2. Qualidade de Código e Boas Práticas

### 2.1. Tipagem Fraca no Hook `useDataTable`

**Observação:** O hook `useDataTable` em `apps/admin/src/lib/hooks/use-datatable.ts` aceita um argumento `fetcher` com parâmetros do tipo `any`.

**Recomendação:**
-   **Worker 2: `improve-datatable-types`**
    -   Introduzir um tipo genérico para os parâmetros do `fetcher` no hook `useDataTable`.
    -   O tipo deve ser flexível o suficiente para aceitar filtros variados, paginação e busca.
    -   Atualizar a chamada do `fetcher` dentro do hook para usar a tipagem forte.

### 2.2. Arquivo de Tipos da API Depreciado

**Observação:** O arquivo `apps/admin/lib/api/types.ts` está marcado como depreciado e contém um `TODO` para migrar para schemas Zod. O arquivo também possui inconsistências e falhas de segurança documentadas nos comentários.

**Recomendação:**
-   Esta é uma tarefa grande demais para um único worker. A migração para Zod deve ser um épico separado. No entanto, podemos corrigir os problemas mais críticos identificados nos comentários do arquivo.

## 3. Segurança

### 3.1. Envio de Hash de Senha do Cliente (Falha Crítica)

**Observação:** As interfaces `CreateUserInput` and `UpdateUserInput` em `apps/admin/lib/api/types.ts` contêm um campo `passwordHash`. Os comentários alertam corretamente que isso é uma falha de segurança grave.

**Recomendação:**
-   **Worker 3: `fix-auth-payload-security`**
    -   Renomear `passwordHash` para `password` nas interfaces `CreateUserInput` e `UpdateUserInput`.
    -   Garantir que qualquer uso dessas interfaces no frontend seja atualizado para enviar a senha em texto plano (que será protegida por HTTPS).
    -   Adicionar um comentário proeminente enfatizando que o backend **DEVE** ser o responsável por fazer o hash da senha.

## 4. Ações Imediatas

Com base nesta análise, os seguintes workers serão spawnados para as correções de alta prioridade:

1.  **`worker-refactor-file-structure`**: Para resolver a duplicação de código e inconsistência estrutural.
2.  **`worker-improve-datatable-types`**: Para melhorar a segurança de tipo do hook `useDataTable`.
3.  **`worker-fix-auth-payload-security`**: Para corrigir a vulnerabilidade de segurança no envio de senhas.