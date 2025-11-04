# Database Policies and Guidelines

## Foreign Key Cascade Policies

This document outlines the foreign key cascade behaviors used in the Rewards Platform database schema.

### ON DELETE RESTRICT Policy

The following foreign keys use `ON DELETE RESTRICT` to maintain audit trail integrity and prevent accidental data loss:

#### LedgerEntry Table
- **LedgerEntry.userId** → User.id (RESTRICT)
  - **Rationale**: Financial audit trail must be preserved. Users with transaction history cannot be deleted.
  - **Alternative**: Implement soft-delete pattern in application code (set User.status = INACTIVE)

- **LedgerEntry.createdById** → User.id (CASCADE for admin deletions)
  - **Rationale**: Tracks who created the ledger entry for audit purposes

#### Redemption Table
- **Redemption.userId** → User.id (RESTRICT)
  - **Rationale**: Redemption history is critical for financial reconciliation
  - **Alternative**: Soft-delete users instead of hard deletion

- **Redemption.rewardId** → Reward.id (RESTRICT)
  - **Rationale**: Prevents deletion of rewards that have been redeemed
  - **Alternative**: Set Reward.status = ARCHIVED instead of deleting

- **Redemption.partnerId** → Partner.id (RESTRICT)
  - **Rationale**: Maintains partner transaction history for reporting
  - **Note**: Could be changed to SET NULL if partner deletion is critical

#### RefreshToken Table
- **RefreshToken.userId** → User.id (RESTRICT)
  - **Rationale**: Prevents token orphaning
  - **Note**: Consider CASCADE or add cleanup job for token revocation

### ON DELETE CASCADE Policy

The following foreign keys use `ON DELETE CASCADE` for automatic cleanup:

#### PasswordResetToken Table
- **PasswordResetToken.userId** → User.id (CASCADE)
  - **Rationale**: Password reset tokens should be deleted when user is deleted
  - **Impact**: All pending password reset tokens for a user are removed on user deletion

### Soft-Delete Pattern Recommendation

For entities with RESTRICT constraints (User, Partner, Reward), implement soft-delete:

```typescript
// Instead of:
await prisma.user.delete({ where: { id } });

// Use:
await prisma.user.update({
  where: { id },
  data: { status: 'INACTIVE', updatedAt: new Date() }
});
```

### Data Integrity Constraints

#### Reward.stock CHECK Constraint
```sql
ALTER TABLE "Reward" ADD CONSTRAINT "Reward_stock_check"
  CHECK (stock IS NULL OR stock >= 0);
```
- **Rationale**: Prevents negative stock values
- **NULL allowed**: For digital rewards with unlimited availability

#### DispatchLog.status ENUM Type
```sql
CREATE TYPE "DispatchStatus" AS ENUM ('PENDING', 'SENT', 'DELIVERED', 'FAILED', 'RETRY');
```
- **Rationale**: Type-safe status values prevent typos and invalid states
- **Migration**: Existing TEXT values converted to ENUM with case-insensitive matching

### Index Strategy

#### Composite Indices
- **LedgerEntry (userId, type)**: Optimizes queries filtering by user and transaction type (EARN vs REDEEM)
- **LedgerEntry (userId, createdAt)**: Optimizes queries for user transaction history

#### Redundant Indices Removed
The following indices were removed as they are redundant with UNIQUE constraints:
- ~~User.email~~ (UNIQUE constraint already creates index)
- ~~User.cpf~~ (UNIQUE constraint already creates index)

### Migration Best Practices

1. **Never use `prisma migrate reset` in production** - Data loss will occur
2. **Always use `prisma migrate deploy`** - Applies pending migrations safely
3. **Test migrations in staging** - Verify data migration logic before production
4. **Backup before major migrations** - Especially when changing column types
5. **Use transactions** - All migrations run in a transaction by default

### Monitoring Recommendations

1. **LedgerEntry growth**: Monitor table size and consider partitioning by date
2. **RefreshToken cleanup**: Implement job to delete expired/revoked tokens
3. **PasswordResetToken cleanup**: Implement job to delete expired/used tokens
4. **Redemption archival**: Consider archival strategy for old redemptions

### Future Considerations

#### Phase 2 Models (Currently Ignored)
- **PointRule**: Ignored until Phase 2 implementation
- **Settings**: Ignored until Phase 2 implementation
- **Action**: Remove @@ignore or move to separate schema file when implementing

#### Potential Optimizations
- Add index on `Redemption.requestedAt` for time-based queries
- Consider materialized view for user point balances
- Evaluate partitioning strategy for high-volume tables (LedgerEntry, AuditLog)

---

**Last Updated**: 2025-11-01
**Maintained By**: Database Team
**Review Schedule**: Quarterly
