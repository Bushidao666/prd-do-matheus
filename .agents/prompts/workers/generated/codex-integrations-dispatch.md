# Worker: Integrations Dispatch

**Worker ID:** codex-integrations-dispatch
**Assigned by:** subagent-integrations
**Priority:** HIGH
**Dependencies:** Backend criou `apps/api/src/services/dispatch/` base structure

## Contexto

Sistema precisa notificar parceiros sobre resgates aprovados via múltiplos canais:
- **WhatsApp**: wa.me link, Twilio API, Z-API (configurável)
- **SMTP**: email com arquivo .txt anexado
- **TXT fallback**: gera arquivo .txt se outros canais falharem

**Fallback chain:** WhatsApp → SMTP → TXT

## Tarefa

Implementar **dispatch providers** completos:

### 1. Backend - Provider: WhatsApp (wa.me)

**Arquivo:** `apps/api/src/services/dispatch/providers/whatsapp.ts`

```typescript
export async function sendWhatsApp(payload: DispatchPayload): Promise<DispatchResult> {
  // 1. Gera link wa.me/{phone}?text={mensagem}
  // 2. Log em DispatchLogs (channel='whatsapp', provider='wa.me')
  // 3. Retorna link para admin abrir manualmente
}
```

**Variáveis de ambiente:**
```
WHATSAPP_PROVIDER=wa.me  # ou twilio, zapi
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_WHATSAPP_FROM=...
ZAPI_INSTANCE_ID=...
ZAPI_TOKEN=...
```

### 2. Backend - Provider: Twilio WhatsApp (opcional)

**Arquivo:** `apps/api/src/services/dispatch/providers/twilio.ts`

```typescript
export async function sendTwilioWhatsApp(payload: DispatchPayload): Promise<DispatchResult> {
  // POST https://api.twilio.com/2010-04-01/Accounts/{AccountSid}/Messages.json
  // Body: { To: 'whatsapp:+5511999998888', From: 'whatsapp:...', Body: '...' }
}
```

### 3. Backend - Provider: Z-API WhatsApp (opcional)

**Arquivo:** `apps/api/src/services/dispatch/providers/zapi.ts`

```typescript
export async function sendZApiWhatsApp(payload: DispatchPayload): Promise<DispatchResult> {
  // POST {baseUrl}/instances/{instanceId}/token/{token}/send-text
  // Body: { phone: '5511999998888', message: '...' }
}
```

### 4. Backend - Provider: SMTP

**Arquivo:** `apps/api/src/services/dispatch/providers/smtp.ts`

```typescript
import nodemailer from 'nodemailer';

export async function sendEmail(payload: DispatchPayload): Promise<DispatchResult> {
  // 1. Gera arquivo .txt do pedido
  // 2. Envia email com .txt anexado
  // 3. Fallback: se anexo bloqueado, corpo inline
  // 4. Log em DispatchLogs (channel='email', provider='smtp')
}
```

**Variáveis de ambiente:**
```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=...
SMTP_PASS=...
SMTP_FROM=noreply@loyalty.com
```

### 5. Backend - Provider: TXT Fallback

**Arquivo:** `apps/api/src/services/dispatch/providers/txt.ts`

```typescript
export async function generateTxtFile(payload: DispatchPayload): Promise<DispatchResult> {
  // 1. Gera arquivo redemption-{id}-{timestamp}.txt
  // 2. Salva em storage/dispatches/
  // 3. Log em DispatchLogs (channel='txt', provider='filesystem')
  // 4. Retorna path para admin baixar
}
```

**Formato do .txt:**
```
PEDIDO_ID: {redemption_id}
DATA: {requested_at_iso}
USUARIO: {user_name} (CPF {cpf})
CONTATO: {phone_e164} | {email}
PARCEIRO: {partner_name} ({partner_code})
ITEM: {product_name}
VALOR_PONTOS: {points_cost}
OBS: {notes}
```

### 6. Backend - Orchestrator

**Arquivo:** `apps/api/src/services/dispatch/index.ts`

```typescript
export async function dispatchRedemption(redemptionId: string): Promise<DispatchResult> {
  // 1. Busca redemption + partner + user
  // 2. Tenta providers em ordem: whatsapp → smtp → txt
  // 3. Se provider falha, tenta próximo
  // 4. Log cada tentativa em DispatchLogs
  // 5. Atualiza Redemption.dispatch { channel, payload, sentAt }
}
```

### 7. Backend - Tabela DispatchLogs (coordenar com Database)

**Schema:**
```prisma
model DispatchLog {
  id            String   @id @default(uuid())
  redemptionId  String   @map("redemption_id")
  redemption    Redemption @relation(fields: [redemptionId], references: [id])
  channel       String   // 'whatsapp', 'email', 'txt'
  provider      String   // 'wa.me', 'twilio', 'zapi', 'smtp', 'filesystem'
  status        String   // 'success', 'failed', 'retry'
  attempt       Int      @default(1)
  providerResponse String?  @map("provider_response") // JSON com resposta
  sentAt        DateTime? @map("sent_at")
  createdAt     DateTime @default(now()) @map("created_at")

  @@unique([redemptionId, channel, attempt])
}
```

### 8. Retry Logic

- WhatsApp falha → retry SMTP
- SMTP falha → retry TXT
- TXT nunca falha (sempre gera arquivo)
- Log todas as tentativas

## Deliverables

- [ ] `apps/api/src/services/dispatch/providers/whatsapp.ts` (wa.me)
- [ ] `apps/api/src/services/dispatch/providers/twilio.ts` (opcional)
- [ ] `apps/api/src/services/dispatch/providers/zapi.ts` (opcional)
- [ ] `apps/api/src/services/dispatch/providers/smtp.ts` (Nodemailer)
- [ ] `apps/api/src/services/dispatch/providers/txt.ts` (filesystem)
- [ ] `apps/api/src/services/dispatch/index.ts` (orchestrator + retry)
- [ ] Migration: DispatchLog table (coordenar com Database)
- [ ] Testes unitários para cada provider
- [ ] Documentação em `docs/DISPATCH.md`

## Validação

**Testes obrigatórios:**
```bash
# 1. Gerar dispatch de resgate
curl -X POST /api/redemptions/{id}/dispatch \
  -H "Authorization: Bearer <admin-token>"

# 2. Verificar DispatchLogs
SELECT * FROM dispatch_logs WHERE redemption_id = '...';

# 3. Simular falha de WhatsApp (deve tentar SMTP)
# 4. Simular falha de SMTP (deve gerar TXT)
```

## Referências

- **Contratos:** `.agents/shared-context/api-contracts.json` endpoints relacionados a dispatch
- **Integration Map:** `.agents/shared-context/integration-map.json` data_flow `dispatch-redemption`

## Coordenação

- **Pergunta ao Backend:** "Backend criou estrutura base de dispatch service em apps/api/src/services/dispatch/?"
- **Pergunta ao Database:** "Posso adicionar tabela DispatchLog? Preciso para auditoria de envios"
- **Notifica Frontend:** "Dispatch pronto com fallback WhatsApp → SMTP → TXT. Frontend pode mostrar preview de envio"

## IMPORTANTE

Este worker **aguarda Backend criar estrutura base** de `apps/api/src/services/dispatch/`. Se ainda não existir, pergunte ao Backend e aguarde sinal verde.
