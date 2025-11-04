import { LedgerEntryType, UserRole, AuditActorType } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { NotFoundError, ForbiddenError, BadRequestError } from '../../lib/errors.js';
import { createAuditLog } from '../../lib/audit.js';

interface GetBalanceInput {
  userId: string;
}

interface GetHistoryQuery {
  userId: string;
  cursor?: string;
  limit?: number;
  order?: 'asc' | 'desc';
}

interface ManualAdjustInput {
  userId: string;
  deltaPoints: number;
  reason: string;
  description?: string;
}

export async function getBalance(input: GetBalanceInput): Promise<{ balance: number }> {
  // Verify user exists
  const user = await prisma.user.findUnique({
    where: { id: input.userId },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  // Calculate balance by summing all ledger entries
  const result = await prisma.ledgerEntry.aggregate({
    where: { userId: input.userId },
    _sum: { points: true },
  });

  const balance = result._sum.points || 0;

  return { balance };
}

export async function getHistory(
  query: GetHistoryQuery,
  requestingUserId: string,
  requestingUserRole: UserRole
) {
  // Non-admin users can only access their own ledger
  if (requestingUserRole !== UserRole.ADMIN && requestingUserId !== query.userId) {
    throw new ForbiddenError('You can only access your own ledger history');
  }

  // Verify user exists
  const user = await prisma.user.findUnique({
    where: { id: query.userId },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  const limit = Math.min(query.limit || 20, 100);
  const order = query.order || 'desc';

  const where: any = { userId: query.userId };

  // Handle cursor-based pagination
  if (query.cursor) {
    if (order === 'desc') {
      where.createdAt = { lt: new Date(query.cursor) };
    } else {
      where.createdAt = { gt: new Date(query.cursor) };
    }
  }

  const entries = await prisma.ledgerEntry.findMany({
    where,
    take: limit + 1, // Fetch one extra to determine if there are more
    orderBy: { createdAt: order },
  });

  const hasMore = entries.length > limit;
  const items = hasMore ? entries.slice(0, limit) : entries;

  const nextCursor = hasMore && items.length > 0
    ? items[items.length - 1].createdAt.toISOString()
    : null;

  return {
    entries: items,
    nextCursor,
  };
}

export async function manualAdjust(
  input: ManualAdjustInput,
  requestingUserId: string
) {
  // Verify user exists
  const user = await prisma.user.findUnique({
    where: { id: input.userId },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  if (input.deltaPoints === 0) {
    throw new BadRequestError('Delta points cannot be zero');
  }

  // FIX P0-5 & P1-6: Use transaction to atomically check balance and create adjustment
  // This prevents race conditions and validates that balance won't go negative
  const result = await prisma.$transaction(async (tx) => {
    // Calculate current balance inside transaction
    const balanceResult = await tx.ledgerEntry.aggregate({
      where: { userId: input.userId },
      _sum: { points: true },
    });

    const currentBalance = balanceResult._sum.points || 0;
    const newBalance = currentBalance + input.deltaPoints;

    // FIX P0-5: Prevent manual adjustments that would result in negative balance
    if (newBalance < 0) {
      throw new BadRequestError(
        `Adjustment would result in negative balance. Current balance: ${currentBalance}, Delta: ${input.deltaPoints}, Resulting balance: ${newBalance}`
      );
    }

    // Create ledger entry
    const entry = await tx.ledgerEntry.create({
      data: {
        userId: input.userId,
        createdById: requestingUserId,
        type: LedgerEntryType.ADJUSTMENT,
        points: input.deltaPoints,
        description: input.description || input.reason,
        metadata: {
          reason: input.reason,
          adjustedBy: requestingUserId,
          balanceBefore: currentBalance,
          balanceAfter: newBalance,
        },
      },
    });

    return { entry, balance: newBalance };
  });

  const { entry, balance } = result;

  await createAuditLog({
    actorId: requestingUserId,
    actorType: AuditActorType.USER,
    action: 'MANUAL_ADJUSTMENT',
    entityName: 'LedgerEntry',
    entityId: entry.id,
    metadata: {
      userId: input.userId,
      deltaPoints: input.deltaPoints,
      reason: input.reason,
      newBalance: balance,
    },
  });

  return {
    entry,
    balance,
  };
}

export async function createLedgerEntry(data: {
  userId: string;
  type: LedgerEntryType;
  points: number;
  description?: string;
  metadata?: any;
  createdById?: string;
  redemptionId?: string;
  importBatchId?: string;
}) {
  return prisma.ledgerEntry.create({
    data: {
      userId: data.userId,
      createdById: data.createdById,
      redemptionId: data.redemptionId,
      importBatchId: data.importBatchId,
      type: data.type,
      points: data.points,
      description: data.description,
      metadata: data.metadata,
    },
  });
}
