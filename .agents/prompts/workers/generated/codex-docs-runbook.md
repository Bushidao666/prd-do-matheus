# Worker Brief: QA Documentation & Runbook

## Objetivo
Produzir documentação operacional e de QA alinhada ao PRD e ao plano de testes, garantindo referência clara para desenvolvedores e equipe de suporte.

## Contexto
- Referências principais: `PRD.md`, `.agents/shared-context/testing-plan.json`, `CODEX-ORCHESTRATION-SYSTEM.md`.
- Documentos ainda inexistentes em `docs/` (criar diretório se necessário).

## Entregáveis Obrigatórios
1. **docs/TESTING.md**
   - Comandos para rodar testes (backend, frontend, mobile, e2e).
   - Estrutura de pastas de testes, coverage targets, troubleshooting rápido.
   - Linkar pipelines (`.github/workflows/ci.yml`).
2. **docs/RUNBOOK.md**
   - Procedimentos para incidentes: falha de testes, seed database, problemas de CI, debugging de integrações.
   - Guia de observabilidade e logs (referenciar registros esperados, ex.: audit log).
3. **docs/DEPLOYMENT.md**
   - Passos para deploy (staging/prod), dependências externas, variáveis `.env`, hooks de QA.
   - Incluir checklist antes do deploy (coverage OK, CI verde, migrations aplicadas).
4. **docs/API.md** (ou atualizar se existir)
   - Sumário dos endpoints core (auth, ledger, resgates, import/export) com exemplos de request/response.
5. **Atualização README.md**
   - Adicionar seção "Quality & Docs" com links para arquivos acima e badge da pipeline (coordenar com CI worker).

## Estilo/Qualidade
- Linguagem objetiva, com tabelas onde fizer sentido (ex.: matriz de testes).
- Seguir ASCII, headings Markdown padrão.
- Manter exemplos de comandos em fenced blocks (`bash`).

## Coordenação
- Trabalhar próximo dos workers de testes/CI para coletar comandos finais.
- Registrar decisões em `.agents/coordination/decisions.jsonl` se definirem padrões relevantes.
- Notificar progresso/bloqueios/conclusão via `.agents/notify.sh`.

## Critérios de Aceite
- Documentos completos, revisados, sem TODOs soltos.
- README com links válidos.
- `docs/` contendo ao menos os quatro arquivos mencionados.

Execute em ciclos ≤2 min e mantenha shared-context atualizado quando relevante.
