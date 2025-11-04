# Database Policies & Constraints

## CASCADE Constraints Policy

### Overview
Este projeto utiliza uma política **RESTRICTIVE** de cascade para preservar a integridade do audit trail financeiro.

### ON DELETE Policies

#### RESTRICT (Audit Trail Protection)
Estas foreign keys **NÃO PERMITEM** deletion do parent record se child records existirem:

- `LedgerEntry.userId → User.id` (ON DELETE RESTRICT)
  - **Razão**: Preservar histórico de transações financeiras
  - **Implicação**: Usuários com ledger entries **não podem ser deletados**
  - **Solução**: Implementar soft-delete (status INACTIVE) na aplicação

- `Redemption.userId → User.id` (ON DELETE RESTRICT)
  - **Razão**: Preservar histórico de resgates
  - **Implicação**: Usuários com redemptions **não podem ser deletados**

- `Redemption.rewardId → Reward.id` (ON DELETE RESTRICT)
  - **Razão**: Preservar registro de qual reward foi resgatado
  - **Implicação**: Rewards com redemptions **não podem ser deletados**
  - **Solução**: Usar status ARCHIVED para "deletar" rewards

- `Redemption.partnerId → Partner.id` (ON DELETE RESTRICT)
  - **Razão**: Preservar registro de qual partner forneceu o reward
  - **Implicação**: Partners com redemptions **não podem ser deletados**
  - **Solução**: Usar status INACTIVE para "deletar" partners

- `RefreshToken.userId → User.id` (ON DELETE RESTRICT)
  - **Razão**: Segurança - tokens ativos devem ser explicitamente revogados
  - **Implicação**: Usuários com refresh tokens ativos **não podem ser deletados**
  - **Solução**: Revocar tokens antes de soft-delete do usuário

#### SET NULL (Less Critical Relations)
Estas foreign keys permitem deletion, setando child FK para NULL:

- `User.partnerId → Partner.id` (ON DELETE SET NULL)
  - **Razão**: Usuário pode existir sem partner
  - **Comportamento**: Se partner é deletado, userId.partnerId vira NULL

- `LedgerEntry.createdById → User.id` (ON DELETE SET NULL)
  - **Razão**: Entry permanece mesmo se admin que criou foi deletado
  - **Comportamento**: createdById vira NULL, entry preservado

- `LedgerEntry.redemptionId → Redemption.id` (ON DELETE SET NULL)
  - **Razão**: Entry permanece mesmo se redemption é deletada
  - **Comportamento**: redemptionId vira NULL

- `DispatchLog.redemptionId → Redemption.id` (ON DELETE SET NULL)
  - **Razão**: Log de dispatch deve permanecer para auditoria
  - **Comportamento**: redemptionId vira NULL

#### CASCADE (Owned Data)
Apenas dados "owned" pelo parent são deletados em cascade:

- `PasswordResetToken.userId → User.id` (ON DELETE CASCADE)
  - **Razão**: Tokens de reset pertencem ao usuário
  - **Comportamento**: Deletar usuário deleta seus reset tokens automaticamente

### Soft-Delete Pattern

Para deletar usuários/partners/rewards com histórico:

```typescript
// ❌ ERRADO - Vai falhar com foreign key constraint
await prisma.user.delete({ where: { id: userId } });

// ✅ CORRETO - Soft delete
await prisma.user.update({
  where: { id: userId },
  data: {
    status: 'INACTIVE',
    email: `deleted_${userId}@example.com`, // libera email para reutilização
  },
});

// Revogar refresh tokens
await prisma.refreshToken.updateMany({
  where: { userId },
  data: { revokedAt: new Date() },
});
```

---

## CHECK Constraints

### Reward.stock
```sql
ALTER TABLE "Reward" ADD CONSTRAINT "Reward_stock_check"
  CHECK (stock IS NULL OR stock >= 0);
```

- **Razão**: Prevenir stock negativo
- **NULL permitido**: Para rewards digitais sem limite de estoque
- **Zero permitido**: Para rewards esgotados (OUT_OF_STOCK status)

### DispatchLog.status
```sql
ALTER TABLE "DispatchLog" ADD CONSTRAINT "DispatchLog_status_check"
  CHECK (status IN ('pending', 'sent', 'failed', 'retrying', 'cancelled'));
```

- **Razão**: Garantir consistência dos valores de status
- **Valores permitidos**: pending, sent, failed, retrying, cancelled
- **Previne**: Typos e valores inválidos (ex: "succes" ao invés de "sent")

---

## Schema Drift Validation

### Como verificar schema drift

```bash
# 1. Verificar status das migrations
npx prisma migrate status

# 2. Gerar nova migration (se houver drift)
npx prisma migrate dev --name fix_schema_drift

# 3. Comparar schema com banco
npx prisma db pull --print  # Gera schema do banco atual
```

### Prevenção de Drift

1. **NUNCA** editar migrations já aplicadas
2. **SEMPRE** criar nova migration para mudanças no schema.prisma
3. **SEMPRE** testar migrations em ambiente de dev antes de produção
4. **SEMPRE** commitar migrations junto com schema.prisma

### Resolução de Drift

Se schema.prisma divergiu do banco:

```bash
# Opção 1: Reset completo (DEV ONLY - APAGA DADOS)
npx prisma migrate reset --force

# Opção 2: Criar migration de correção (PRODUÇÃO)
npx prisma migrate dev --name fix_drift --create-only
# Editar migration.sql manualmente
npx prisma migrate deploy
```

---

## Performance Optimizations

### Composite Indices

```prisma
// LedgerEntry - comum filtrar por user E tipo de transação
@@index([userId, type])

// User - comum filtrar por role E status
@@index([role, status])
```

### Redundant Indices Removed

```prisma
// ❌ REMOVIDO - email e cpf já têm UNIQUE constraint que cria index
// @@index([email])
// @@index([cpf])
```

UNIQUE constraints automaticamente criam índices, então adicionar @@index é redundante.

---

## Migration History

| Migration | Date | Description |
|-----------|------|-------------|
| 20251101_init | 2025-11-01 | Initial schema + DispatchLog |
| 20251102022217_add_password_reset_token | 2025-11-02 | Add PasswordResetToken table |
| 20251102022500_database_fixes | 2025-11-02 | Add CHECK constraints + composite index |

---

**Last Updated**: 2025-11-02
**Maintained By**: Database Team
