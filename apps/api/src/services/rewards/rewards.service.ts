import { RewardStatus, UserRole, AuditActorType, Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { NotFoundError, ForbiddenError, BadRequestError } from '../../lib/errors.js';
import { createAuditLog } from '../../lib/audit.js';

interface ListRewardsQuery {
  partnerId?: string;
  category?: string;
  status?: RewardStatus;
  search?: string;
  page?: number;
  pageSize?: number;
}

interface CreateRewardInput {
  partnerId: string;
  name: string;
  description?: string;
  imageUrl?: string;
  category?: string;
  pointsCost: number;
  stock?: number;
  status?: RewardStatus;
}

interface UpdateRewardInput {
  name?: string;
  description?: string;
  imageUrl?: string;
  category?: string;
  pointsCost?: number;
  stock?: number;
  status?: RewardStatus;
}

export async function listRewards(
  query: ListRewardsQuery,
  requestingUserId: string,
  requestingUserRole: UserRole,
  userPartnerId?: string | null
) {
  const page = query.page || 1;
  const pageSize = Math.min(query.pageSize || 20, 100);
  const skip = (page - 1) * pageSize;

  // Fixed: Replaced 'any' with proper Prisma.RewardWhereInput type for type safety
  const where: Prisma.RewardWhereInput = {};

  // FIX P2-4: Partners can see all their own rewards (not just ACTIVE)
  // This allows partners to manage INACTIVE/ARCHIVED rewards for reporting
  if (requestingUserRole === UserRole.PARTNER && userPartnerId) {
    where.partnerId = userPartnerId;
    // Status filter removed - partners can see all statuses for their rewards
  }

  if (query.partnerId) {
    where.partnerId = query.partnerId;
  }

  if (query.category) {
    where.category = query.category;
  }

  // Apply status filter for both ADMIN and PARTNER if provided in query
  if (query.status) {
    where.status = query.status;
  }

  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { description: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [rewards, total] = await Promise.all([
    prisma.reward.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.reward.count({ where }),
  ]);

  const totalPages = Math.ceil(total / pageSize);

  return {
    data: rewards,
    meta: {
      total,
      page,
      pageSize,
      totalPages,
    },
  };
}

export async function getRewardById(
  id: string,
  requestingUserId: string,
  requestingUserRole: UserRole,
  userPartnerId?: string | null
) {
  const reward = await prisma.reward.findUnique({
    where: { id },
  });

  if (!reward) {
    throw new NotFoundError('Reward not found');
  }

  // Partners can only access their own rewards with ACTIVE status
  if (requestingUserRole === UserRole.PARTNER) {
    if (reward.partnerId !== userPartnerId || reward.status !== RewardStatus.ACTIVE) {
      throw new ForbiddenError('You can only access your own active rewards');
    }
  }

  return reward;
}

// Helper function to check if user can manage a reward
async function canManageReward(
  rewardId: string,
  requestingUserRole: UserRole,
  userPartnerId?: string | null
): Promise<boolean> {
  // FIX P2-6: Early return for ADMIN to avoid unnecessary DB query
  if (requestingUserRole === UserRole.ADMIN) {
    return true;
  }

  // Partners can only manage their own rewards
  if (requestingUserRole === UserRole.PARTNER && userPartnerId) {
    const reward = await prisma.reward.findUnique({
      where: { id: rewardId },
      select: { partnerId: true },
    });

    if (!reward) {
      return false;
    }

    return reward.partnerId === userPartnerId;
  }

  return false;
}

export async function createReward(
  input: CreateRewardInput,
  requestingUserId: string,
  requestingUserRole: UserRole,
  userPartnerId?: string | null
) {
  // If user is a partner, auto-set partnerId to their partner record
  if (requestingUserRole === UserRole.PARTNER) {
    if (!userPartnerId) {
      throw new ForbiddenError('Partner user must have a partnerId');
    }
    input.partnerId = userPartnerId;
  }
  // Verify partner exists
  const partner = await prisma.partner.findUnique({
    where: { id: input.partnerId },
  });

  if (!partner) {
    throw new BadRequestError('Partner not found');
  }

  // FIX P3-1: Points cost validation moved to Zod schema (z.number().int().positive())
  // No need for duplicate validation here

  const reward = await prisma.reward.create({
    data: {
      partnerId: input.partnerId,
      name: input.name,
      description: input.description,
      imageUrl: input.imageUrl,
      category: input.category,
      pointsCost: input.pointsCost,
      stock: input.stock,
      status: input.status || RewardStatus.ACTIVE,
    },
  });

  await createAuditLog({
    actorId: requestingUserId,
    actorType: AuditActorType.USER,
    action: 'CREATE',
    entityName: 'Reward',
    entityId: reward.id,
    changes: { created: reward },
  });

  return reward;
}

export async function updateReward(
  id: string,
  input: UpdateRewardInput,
  requestingUserId: string,
  requestingUserRole: UserRole,
  userPartnerId?: string | null
) {
  // Check authorization
  const canManage = await canManageReward(id, requestingUserRole, userPartnerId);

  if (!canManage) {
    throw new ForbiddenError(
      'You do not have permission to update this reward'
    );
  }

  const existingReward = await prisma.reward.findUnique({ where: { id } });

  if (!existingReward) {
    throw new NotFoundError('Reward not found');
  }

  // FIX P3-1: Points cost validation moved to Zod schema (z.number().int().positive())
  // No need for duplicate validation here

  const reward = await prisma.reward.update({
    where: { id },
    data: input,
  });

  await createAuditLog({
    actorId: requestingUserId,
    actorType: AuditActorType.USER,
    action: 'UPDATE',
    entityName: 'Reward',
    entityId: reward.id,
    changes: { before: existingReward, after: reward },
  });

  return reward;
}

export async function deleteReward(
  id: string,
  requestingUserId: string,
  requestingUserRole: UserRole,
  userPartnerId?: string | null
) {
  // Check authorization
  const canManage = await canManageReward(id, requestingUserRole, userPartnerId);

  if (!canManage) {
    throw new ForbiddenError(
      'You do not have permission to delete this reward'
    );
  }

  const reward = await prisma.reward.findUnique({ where: { id } });

  if (!reward) {
    throw new NotFoundError('Reward not found');
  }

  // Check if reward has associated redemptions
  const redemptionsCount = await prisma.redemption.count({
    where: { rewardId: id },
  });

  if (redemptionsCount > 0) {
    throw new BadRequestError(
      'Cannot delete reward with existing redemptions. Consider marking it as inactive instead.'
    );
  }

  await prisma.reward.delete({ where: { id } });

  await createAuditLog({
    actorId: requestingUserId,
    actorType: AuditActorType.USER,
    action: 'DELETE',
    entityName: 'Reward',
    entityId: id,
    changes: { deleted: reward },
  });
}
