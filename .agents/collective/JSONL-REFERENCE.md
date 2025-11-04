# 📚 JSONL Reference (coordination/)

## questions.jsonl
- Campos obrigatórios: `id`, `from`, `to`, `question`, `priority`, `timestamp`, `status`
- Campos opcionais: `context` (string), `tags` (lista de strings), `relates_to` (arquivo/endpoint/claim)
- Status: `waiting`, `answered`, `cancelled`

## answers.jsonl
- Campos: `question_id`, `from`, `answer`, `timestamp`
- Opcionais: `resolution` (`ok|partial|need-followup`), `next_steps`

## notifications.jsonl
- Campos obrigatórios: `from`, `type`, `message`, `timestamp`
- Recomendações por tipo:
  - `progress`: incluir `details` (JSON) com arquivos, percentual, claim_id
  - `completion`: incluir `artifacts` (paths, logs), `tests`
  - `blocker`: incluir `blocking` (lista de agentes/recursos), `reason`
  - `spawn-request`: `worker_id`, `prompt_path` ou `prompt_inline`, `timeout_ms`
  - `decision`, `info`, `claim` etc seguem campo `details`

## decisions.jsonl
- Campos: `id`, `from`, `decision`, `rationale`, `affects` (lista), `timestamp`
- Opcionais: `supersedes`, `references`, `owner`

## claims.jsonl
- Eventos append-only com campos:
  - `claim_id`, `event_id`, `action` (`claim|renew|release`), `status` (`active|released`)
  - `from`, `resource`, `reason`, timestamps (`started_at`/`timestamp`), `expires_at`, `ttl_sec`
- Use `.agents/claim.sh`, `.agents/renew-claim.sh`, `.agents/release-claim.sh`

## progress/*.json
- Mantenha: `agent`, `status`, `last_updated`, `current_task`, `pid`, `note`
- Atualize a cada ciclo de trabalho ou quando mudar de estado
