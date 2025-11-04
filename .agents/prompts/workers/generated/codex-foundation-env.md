# Worker: codex-foundation-env

## Contexto
- Fase foundation exige `.env.example` completo e documentação de variáveis.
- Arquivo atual contém apenas `NODE_ENV`, `HOST`, `PORT`, `NEXT_PUBLIC_API_BASE_URL` e `DATABASE_URL`, faltando variáveis para autenticação, integrações e canais de disparo descritos no PRD.
- Diretório `docs/` será criado pelo worker de monorepo; este worker deve gerar `docs/.env-guide.md` com instruções.

## Objetivo
Expandir `.env.example` com todas as variáveis necessárias para API, admin (Next.js) e mobile (Expo), além de integrações (SMTP, WhatsApp/dispatch), garantindo instruções claras em `docs/.env-guide.md`.

## Tarefas
1. Fazer claim de `.env.example` e `docs/.env-guide.md` antes de editar.
2. Atualizar `.env.example` com seções comentadas e valores placeholder (nunca inserir segredos reais). Incluir pelo menos:
   - Gerais: `NODE_ENV`, `LOG_LEVEL`.
   - API: `HOST`, `PORT`, `API_BASE_URL` (interna), `JWT_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN`, `BCRYPT_SALT_ROUNDS`.
   - Database: `DATABASE_URL` (com exemplo comentado).
   - Admin Web: `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_APP_URL`.
   - Mobile: `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_SUPABASE_URL` (placeholder para futuras integrações), `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
   - Dispatch/Integrações: `WHATSAPP_API_BASE_URL`, `WHATSAPP_API_KEY`, `WHATSAPP_PHONE_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, `DISPATCH_FALLBACK_EMAIL`,
     `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_DEFAULT_FROM`.
   - Importação/Relatórios: `UPLOAD_MAX_FILE_SIZE_MB`, `REPORTS_EXPORT_BUCKET` (placeholder), `AUDIT_WEBHOOK_URL` (para logs futuros).
   - Feature flags iniciais: `ENABLE_MOCK_DISPATCH`, `ENABLE_SEED_DATA`.
3. Inserir comentários concisos explicando cada bloco e valores de exemplo quando fizer sentido (e.g., `JWT_ACCESS_EXPIRES_IN=15m`).
4. Criar `docs/.env-guide.md` detalhando:
   - Tabela ou seções por área (Backend, Admin, Mobile, Integrações).
   - Tipo de valor esperado, se é obrigatório e dicas para ambiente de desenvolvimento.
   - Passos para gerar segredos (ex.: `openssl rand -hex 32`).
   - Observações sobre canal de disparo (ordem WhatsApp → SMTP → TXT) conforme decisões existentes.
5. Atualizar `.agents/progress/codex-foundation-env.json` (status, progresso, timestamp) em cada bloco relevante.
6. Emitir notificações `progress` quando `.env.example` estiver preenchido e `completion` ao finalizar, mencionando também o guia.
7. Liberar claims ao concluir.

## Restrições
- Não criar `.env` real nem preencher valores reais de credenciais.
- Manter arquivos em ASCII e com final de linha LF.
- Seguir indentação/estilo existente (2 espaços em YAML/JSON e alinhamento consistente nas listas do guia).

## Entregáveis esperados
- `.env.example` completo com comentários claros e variáveis enumeradas.
- `docs/.env-guide.md` descrevendo cada variável e instruções de configuração.
- Progress/Completion registrados em coordenação.
