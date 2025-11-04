-- P0-BLOCKER: Add CHECK constraints for data integrity
-- Prevent negative stock for rewards (NULL allowed for digital/unlimited rewards)
ALTER TABLE "Reward" ADD CONSTRAINT "reward_stock_non_negative" CHECK ("stock" IS NULL OR "stock" >= 0);

-- Ensure redemption quantity is always positive
ALTER TABLE "Redemption" ADD CONSTRAINT "redemption_quantity_positive" CHECK ("quantity" > 0);

-- Ensure redemption total points is always positive
ALTER TABLE "Redemption" ADD CONSTRAINT "redemption_total_points_positive" CHECK ("totalPoints" > 0);

-- Prevent duplicate dispatch log entries for same attempt
ALTER TABLE "DispatchLog" ADD CONSTRAINT "dispatchlog_unique_attempt" UNIQUE ("redemptionId", "attemptNumber");

-- P1-CRITICAL: Add composite index on LedgerEntry for common query pattern (userId, type)
CREATE INDEX "LedgerEntry_userId_type_idx" ON "LedgerEntry"("userId", "type");

-- P1-CRITICAL: Create DispatchStatus enum and migrate DispatchLog.status from TEXT to ENUM
-- Step 1: Create the enum type
CREATE TYPE "DispatchStatus" AS ENUM ('PENDING', 'SENT', 'DELIVERED', 'FAILED', 'RETRY');

-- Step 2: Add new column with enum type
ALTER TABLE "DispatchLog" ADD COLUMN "status_new" "DispatchStatus" NOT NULL DEFAULT 'PENDING';

-- Step 3: Migrate existing data (handle case-insensitive matching)
UPDATE "DispatchLog"
SET "status_new" = CASE
  WHEN UPPER(status) = 'PENDING' THEN 'PENDING'::"DispatchStatus"
  WHEN UPPER(status) = 'SENT' THEN 'SENT'::"DispatchStatus"
  WHEN UPPER(status) = 'DELIVERED' THEN 'DELIVERED'::"DispatchStatus"
  WHEN UPPER(status) = 'FAILED' THEN 'FAILED'::"DispatchStatus"
  WHEN UPPER(status) = 'RETRY' OR UPPER(status) = 'RETRYING' THEN 'RETRY'::"DispatchStatus"
  ELSE 'PENDING'::"DispatchStatus"
END;

-- Step 4: Drop old column and rename new column
ALTER TABLE "DispatchLog" DROP COLUMN "status";
ALTER TABLE "DispatchLog" RENAME COLUMN "status_new" TO "status";

-- NOTE: Redundant indices on User.email and User.cpf removed from schema.prisma
-- These fields already have UNIQUE constraints which create indices automatically
-- Migration not needed as indices were never applied (only in schema.prisma)
