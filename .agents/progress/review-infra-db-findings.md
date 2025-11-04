# Análise de Infraestrutura e Banco de Dados - Achados

**Data:** 2025-11-01
**Agente:** `subagent-review-infra-db`

Este relatório detalha os problemas e as oportunidades de melhoria identificados na configuração de infraestrutura (`Docker`), banco de dados (`Prisma`), dependências (`NPM`) e configuração do `TypeScript` do projeto.

---

### 1. Docker (`docker-compose.yml`)

| Gravidade | Categoria  | Problema                                                                                             | Recomendação                                                                                                                            |
| :-------- | :--------- | :--------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------- |
| **ALTA**  | Segurança  | A senha do banco de dados (`POSTGRES_PASSWORD`) está hardcoded no arquivo.                           | Remover a senha e usar um arquivo `.env` (já presente no `.gitignore`) para carregar as variáveis de ambiente de forma segura.         |
| **MÉDIA** | Segurança  | Os serviços `api` e `web` rodam com o usuário `root` dentro dos contêineres.                         | Criar um usuário não-root (ex: `node`) nos Dockerfiles (quando forem criados) e especificar `user: "node"` nos serviços do compose. |
| **BAIXA** | Otimização | O comando `npm install` é executado toda vez que o serviço `api` inicia.                             | O `npm install` deve ser parte do processo de build da imagem Docker para evitar reinstalações desnecessárias a cada subida.         |
| **BAIXA** | Otimização | As imagens não são otimizadas para produção (sem builds multi-stage).                                | Implementar builds multi-stage para criar imagens de produção menores e mais seguras, contendo apenas o código compilado e as dependências de produção. |
| **BAIXA** | Fragilidade| O serviço `web` usa um loop `while` para esperar pela `node_modules`, indicando uma inicialização frágil. | Garantir que as dependências sejam instaladas de forma mais robusta, preferencialmente durante o build da imagem.                  |

---

### 2. Prisma (`schema.prisma`)

| Gravidade | Categoria   | Achado                                     | Recomendação      |
| :-------- | :---------- | :----------------------------------------- | :---------------- |
| **OK**    | Estrutura   | O schema está bem estruturado e normalizado. | Nenhuma ação necessária. |
| **OK**    | Índices     | Índices apropriados estão em uso.          | Nenhuma ação necessária. |

---

### 3. Dependências (`package.json`)

| Gravidade | Categoria    | Problema                                                                                             | Recomendação                                                                                                                            |
| :-------- | :----------- | :--------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------- |
| **MÉDIA** | Consistência | Versões inconsistentes para `zod`, `typescript` e `vitest` entre os workspaces.                      | Unificar as versões das dependências. Mover `typescript` para a raiz do monorepo e usar a mesma versão para `zod` e `vitest` em todos os pacotes. |
| **MÉDIA** | Correção     | A dependência `expo` está presente nos pacotes `api` e `admin`, onde não é utilizada.                | Remover a dependência `expo` dos arquivos `package.json` dos aplicativos `api` e `admin`.                                             |

---

### 4. TypeScript (`tsconfig.json`)

| Gravidade | Categoria      | Achado                                                                    | Recomendação           |
| :-------- | :------------- | :------------------------------------------------------------------------ | :--------------------- |
| **OK**    | Configuração   | As configurações são apropriadas para cada tipo de projeto (`api`, `admin`, `mobile`). | Nenhuma ação necessária. |
| **OK**    | Boas Práticas  | O modo `strict` está ativado (via `tsconfig.base.json` ou localmente), o que é excelente. | Nenhuma ação necessária. |