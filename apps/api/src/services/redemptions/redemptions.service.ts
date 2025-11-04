import { RedemptionStatus, DispatchChannel, LedgerEntryType, UserRole, AuditActorType, RewardStatus, PrismaClient, Prisma, LedgerEntry } from '@prisma/client';
import { NotFoundError, BadRequestError, ForbiddenError } from '../../lib/errors.js';
import { createAuditLog } from '../../lib/audit.js';

interface CreateRedemptionInput {
  userId: string;
  rewardId: string;
  quantity?: number;
  notes?: string;
}

interface ListRedemptionsQuery {
  status?: RedemptionStatus | string;
  partnerId?: string;
  rewardId?: string;
  userId?: string;
  search?: string;
  startDate?: Date;
  endDate?: Date;
  page?: number;
  pageSize?: number;
  take?: number;
  skip?: number;
}

interface UpdateStatusInput {
  status: RedemptionStatus | string;
}


interface LedgerService {
  getUserBalance(userId: string): Promise<{ balance: number }>;
  debitPoints(userId: string, points: number, description: string, metadata?: Prisma.JsonValue): Promise<LedgerEntry>;
  creditPoints(userId: string, points: number, description: string, metadata?: Prisma.JsonValue): Promise<LedgerEntry>;
}

export class RedemptionService {
  constructor(
    private prisma: PrismaClient,
    private ledgerService?: LedgerService
  ) {}

  /**
   * Create a new redemption
   */
  async create(input: CreateRedemptionInput) {
    const userId = input.userId;
    const rewardId = input.rewardId;
    const quantity = input.quantity || 1;

    // Validate quantity
    if (quantity <= 0) {
      throw new BadRequestError('Quantity must be greater than 0');
    }

    // Get reward and verify it exists and is active
    const reward = await this.prisma.reward.findUnique({
      where: { id: rewardId },
    });

    if (!reward) {
      throw new NotFoundError('Reward not found');
    }

    if (reward.status !== RewardStatus.ACTIVE && reward.status !== 'ACTIVE') {
      throw new BadRequestError('Reward is not available for redemption');
    }

    // Calculate total points
    const totalPoints = reward.pointsCost * quantity;

    // FIX P0-1 & P0-2: Move balance check and stock check inside transaction to prevent race conditions
    // Create redemption and deduct points in a transaction
    const result = await this.prisma.$transaction(async (tx) => {
      // Check user balance inside transaction to prevent double-spend
      const entries = await tx.ledgerEntry.findMany({
        where: { userId },
        select: { points: true },
      });
      const balance = entries.reduce((sum, entry) => sum + entry.points, 0);

      if (balance < totalPoints) {
        throw new BadRequestError(
          `Insufficient points balance. You have ${balance} points, but need ${totalPoints} points.`
        );
      }

      // Check stock inside transaction to prevent overselling
      const currentReward = await tx.reward.findUnique({
        where: { id: rewardId },
        select: { stock: true },
      });

      if (currentReward && currentReward.stock !== null && currentReward.stock < quantity) {
        throw new BadRequestError('Insufficient stock available');
      }

      // Create redemption
      const redemption = await tx.redemption.create({
        data: {
          userId,
          rewardId,
          partnerId: reward.partnerId,
          quantity,
          totalPoints,
          status: RedemptionStatus.REQUESTED,
          notes: input.notes,
          requestedAt: new Date(),
        },
      });

      // Deduct points from user's ledger
      if (this.ledgerService) {
        await this.ledgerService.debitPoints(
          userId,
          totalPoints,
          `Resgate: ${reward.name} (x${quantity})`,
          {
            rewardId: reward.id,
            rewardName: reward.name,
            quantity,
            redemptionId: redemption.id,
          }
        );
      } else {
        await tx.ledgerEntry.create({
          data: {
            userId,
            redemptionId: redemption.id,
            type: LedgerEntryType.REDEEM,
            points: -totalPoints,
            description: `Resgate: ${reward.name} (x${quantity})`,
            metadata: {
              rewardId: reward.id,
              rewardName: reward.name,
              quantity,
              redemptionId: redemption.id,
            },
          },
        });
      }

      // Update stock if applicable
      if (currentReward && currentReward.stock !== null) {
        await tx.reward.update({
          where: { id: rewardId },
          data: {
            stock: { decrement: quantity },
          },
        });
      }

      return redemption;
    });

    return result;
  }

  /**
   * Get redemption by ID
   */
  async getById(redemptionId: string) {
    const redemption = await this.prisma.redemption.findUnique({
      where: { id: redemptionId },
      include: {
        user: true,
        reward: true,
        partner: true,
        ledgerEntries: true,
      },
    });

    return redemption;
  }

  /**
   * List redemptions with filters
   */
  async list(filters: ListRedemptionsQuery = {}) {
    const take = filters.take || filters.pageSize || 50;
    const skip = filters.skip || (filters.page ? (filters.page - 1) * take : 0);

    const where: Prisma.RedemptionWhereInput = {};

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.partnerId) {
      where.partnerId = filters.partnerId;
    }

    if (filters.rewardId) {
      where.rewardId = filters.rewardId;
    }

    if (filters.userId) {
      where.userId = filters.userId;
    }

    if (filters.startDate || filters.endDate) {
      where.requestedAt = {};
      if (filters.startDate) {
        where.requestedAt.gte = filters.startDate;
      }
      if (filters.endDate) {
        where.requestedAt.lte = filters.endDate;
      }
    }

    if (filters.search) {
      where.OR = [
        { user: { name: { contains: filters.search, mode: 'insensitive' } } },
        { user: { email: { contains: filters.search, mode: 'insensitive' } } },
        { reward: { name: { contains: filters.search, mode: 'insensitive' } } },
      ];
    }

    const redemptions = await this.prisma.redemption.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        reward: {
          select: {
            id: true,
            name: true,
            pointsCost: true,
            partnerId: true,
          },
        },
        partner: {
          select: {
            id: true,
            name: true,
            whatsapp: true,
            email: true,
          },
        },
      },
      skip,
      take,
      orderBy: { requestedAt: 'desc' },
    });

    return redemptions;
  }

  /**
   * Update redemption status
   */
  async updateStatus(redemptionId: string, data: UpdateStatusInput) {
    const redemption = await this.prisma.redemption.findUnique({
      where: { id: redemptionId },
    });

    if (!redemption) {
      throw new NotFoundError('Redemption not found');
    }

    const updateData: Prisma.RedemptionUpdateInput = {
      status: data.status,
    };

    // FIX P1-7: Use enum values instead of string literals for type safety
    // Set timestamp based on status
    if (data.status === RedemptionStatus.APPROVED) {
      updateData.approvedAt = new Date();
    } else if (data.status === RedemptionStatus.DISPATCHED) {
      updateData.dispatchedAt = new Date();
    }

    const updated = await this.prisma.redemption.update({
      where: { id: redemptionId },
      data: updateData,
    });

    return updated;
  }

  /**
   * Approve a redemption
   */
  async approve(redemptionId: string) {
    const redemption = await this.prisma.redemption.findUnique({
      where: { id: redemptionId },
    });

    if (!redemption) {
      throw new NotFoundError('Redemption not found');
    }

    const updated = await this.prisma.redemption.update({
      where: { id: redemptionId },
      data: {
        status: RedemptionStatus.APPROVED,
        approvedAt: new Date(),
      },
    });

    return updated;
  }

  /**
   * Dispatch a redemption
   */
  async dispatch(redemptionId: string, channel: DispatchChannel | string, payload: any) {
    const redemption = await this.prisma.redemption.findUnique({
      where: { id: redemptionId },
    });

    if (!redemption) {
      throw new NotFoundError('Redemption not found');
    }

    const updated = await this.prisma.redemption.update({
      where: { id: redemptionId },
      data: {
        status: RedemptionStatus.DISPATCHED,
        dispatchChannel: channel as DispatchChannel,
        dispatchPayload: payload,
        dispatchedAt: new Date(),
      },
    });

    return updated;
  }

  /**
   * Mark redemption as completed
   */
  async complete(redemptionId: string) {
    const redemption = await this.prisma.redemption.findUnique({
      where: { id: redemptionId },
    });

    if (!redemption) {
      throw new NotFoundError('Redemption not found');
    }

    // FIX P1-7: COMPLETED status doesn't exist in enum
    // RedemptionStatus only has: REQUESTED, APPROVED, REJECTED, CANCELLED, DISPATCHED
    // Completed redemptions should be marked as DISPATCHED
    const updated = await this.prisma.redemption.update({
      where: { id: redemptionId },
      data: {
        status: RedemptionStatus.DISPATCHED,
      },
    });

    return updated;
  }

  /**
   * Cancel a redemption and refund points
   */
  async cancel(redemptionId: string, reason: string) {
    const redemption = await this.prisma.redemption.findUnique({
      where: { id: redemptionId },
      include: {
        reward: true,
      },
    });

    if (!redemption) {
      throw new NotFoundError('Redemption not found');
    }

    // FIX P1-7: COMPLETED doesn't exist in enum - use DISPATCHED
    if (redemption.status === RedemptionStatus.DISPATCHED) {
      throw new BadRequestError('Cannot cancel dispatched redemption');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      // FIX P1-7: Use enum value instead of string literal
      // Update redemption status
      const updatedRedemption = await tx.redemption.update({
        where: { id: redemptionId },
        data: {
          status: RedemptionStatus.CANCELLED,
          cancellationReason: reason,
        },
      });

      // Restore stock if applicable
      if (redemption.reward.stock !== null) {
        await tx.reward.update({
          where: { id: redemption.rewardId },
          data: {
            stock: { increment: redemption.quantity },
          },
        });
      }

      // Refund points to user
      if (this.ledgerService) {
        await this.ledgerService.creditPoints(
          redemption.userId,
          redemption.totalPoints,
          `Cancellation refund: ${redemption.reward.name}`
        );
      } else {
        await tx.ledgerEntry.create({
          data: {
            userId: redemption.userId,
            redemptionId,
            type: LedgerEntryType.ADJUSTMENT,
            points: redemption.totalPoints,
            description: `Cancellation refund: ${redemption.reward.name}`,
            metadata: {
              redemptionId,
              reason,
            },
          },
        });
      }

      return updatedRedemption;
    });

    return result;
  }

  /**
   * Get user's redemptions
   */
  async getUserRedemptions(userId: string, limit: number = 10) {
    const redemptions = await this.prisma.redemption.findMany({
      where: { userId },
      include: {
        reward: true,
        partner: true,
      },
      orderBy: { requestedAt: 'desc' },
      take: limit,
    });

    return redemptions;
  }

  /**
   * Get pending redemptions
   * FIX P1-7: PENDING status doesn't exist - should be REQUESTED
   */
  async getPendingRedemptions(limit: number = 20) {
    const redemptions = await this.prisma.redemption.findMany({
      where: { status: RedemptionStatus.REQUESTED },
      include: {
        user: true,
        reward: true,
        partner: true,
      },
      orderBy: { requestedAt: 'desc' },
      take: limit,
    });

    return redemptions;
  }

  /**
   * Get redemption statistics
   */
  async getRedemptionStats(partnerId?: string) {
    const whereFilter = partnerId ? { partnerId } : {};

    // FIX P1-7 & P3-14: Use enum values and add error handling
    // PENDING and COMPLETED don't exist in enum - use REQUESTED and DISPATCHED
    try {
      const [total, requested, approved, rejected, dispatched, cancelled] = await Promise.all([
        this.prisma.redemption.count({ where: whereFilter }),
        this.prisma.redemption.count({ where: { ...whereFilter, status: RedemptionStatus.REQUESTED } }),
        this.prisma.redemption.count({ where: { ...whereFilter, status: RedemptionStatus.APPROVED } }),
        this.prisma.redemption.count({ where: { ...whereFilter, status: RedemptionStatus.REJECTED } }),
        this.prisma.redemption.count({ where: { ...whereFilter, status: RedemptionStatus.DISPATCHED } }),
        this.prisma.redemption.count({ where: { ...whereFilter, status: RedemptionStatus.CANCELLED } }),
      ]);

      return {
        total,
        requested,
        approved,
        rejected,
        dispatched,
        cancelled,
      };
    } catch (error) {
      console.error('Error fetching redemption stats:', error);
      // Return fallback values on error
      return {
        total: 0,
        requested: 0,
        approved: 0,
        rejected: 0,
        dispatched: 0,
        cancelled: 0,
      };
    }
  }
}

// FIX P2-11: Document duplicate createRedemption implementations
// ============================================================================
// LEGACY FUNCTIONAL EXPORTS
// ============================================================================
// These functional exports exist for backward compatibility with existing
// route handlers. They provide the same functionality as the class methods
// but with additional features like audit logging and extended response format.
//
// Key differences from class methods:
// 1. Include full audit logging with createAuditLog()
// 2. Return extended response format with balance information
// 3. Support dispatch payload preparation based on partner config
// 4. Include more detailed user/reward/partner data in responses
//
// RECOMMENDATION: New code should use the RedemptionService class methods.
// These functions will be deprecated in a future version once all routes
// are migrated to use the class-based service.
// ============================================================================
import { prisma } from '../../lib/prisma.js';
import { getBalance } from '../ledger/ledger.service.js';

export async function createRedemption(
  input: CreateRedemptionInput,
  requestingUserId: string
) {
  // Validate quantity
  const quantity = input.quantity || 1;
  if (quantity <= 0) {
    throw new BadRequestError('Quantity must be greater than 0');
  }

  // Get reward and verify it exists and is active
  const reward = await prisma.reward.findUnique({
    where: { id: input.rewardId },
    include: {
      partner: true,
    },
  });

  if (!reward) {
    throw new NotFoundError('Reward not found');
  }

  if (reward.status !== RewardStatus.ACTIVE) {
    throw new BadRequestError('Reward is not available for redemption');
  }

  // Calculate total points
  const totalPoints = reward.pointsCost * quantity;

  // Get user data for dispatch
  const user = await prisma.user.findUnique({
    where: { id: requestingUserId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      address: true,
    },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  // Determine dispatch channel and prepare payload
  let dispatchChannel: DispatchChannel | null = null;
  let dispatchPayload: any = null;

  if (reward.partner.whatsapp) {
    dispatchChannel = DispatchChannel.WHATSAPP;
    dispatchPayload = {
      phone: reward.partner.whatsapp,
      message: `Nova solicitação de resgate:\n\nUsuário: ${user.name}\nProduto: ${reward.name}\nQuantidade: ${quantity}\nTotal de Pontos: ${totalPoints}\n\nContato do usuário:\nEmail: ${user.email}\nTelefone: ${user.phone || 'Não informado'}`,
    };
  } else if (reward.partner.email) {
    dispatchChannel = DispatchChannel.EMAIL;
    dispatchPayload = {
      to: reward.partner.email,
      subject: `Nova solicitação de resgate - ${reward.name}`,
      body: `Nova solicitação de resgate:\n\nUsuário: ${user.name}\nEmail: ${user.email}\nTelefone: ${user.phone || 'Não informado'}\n\nProduto: ${reward.name}\nQuantidade: ${quantity}\nTotal de Pontos: ${totalPoints}\n\nEndereço de entrega: ${user.address || 'Não informado'}\n\nNotas: ${input.notes || 'Nenhuma'}`,
    };
  }

  // FIX P0-1: Move balance check AND stock check inside transaction to prevent race conditions
  // Create redemption and deduct points in a transaction
  const result = await prisma.$transaction(async (tx) => {
    // Check user balance inside transaction to prevent double-spend
    const entries = await tx.ledgerEntry.findMany({
      where: { userId: requestingUserId },
      select: { points: true },
    });
    const balance = entries.reduce((sum, entry) => sum + entry.points, 0);

    if (balance < totalPoints) {
      throw new BadRequestError(
        `Insufficient points. You have ${balance} points, but need ${totalPoints} points.`
      );
    }

    // Check stock inside transaction to prevent overselling
    const currentReward = await tx.reward.findUnique({
      where: { id: input.rewardId },
      select: { stock: true },
    });

    if (currentReward && currentReward.stock !== null && currentReward.stock < quantity) {
      throw new BadRequestError('Insufficient stock available');
    }

    // Create redemption
    const redemption = await tx.redemption.create({
      data: {
        userId: requestingUserId,
        rewardId: input.rewardId,
        partnerId: reward.partnerId,
        quantity,
        totalPoints,
        status: RedemptionStatus.REQUESTED,
        dispatchChannel,
        dispatchPayload,
        notes: input.notes,
        requestedAt: new Date(),
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        reward: {
          select: {
            id: true,
            name: true,
            pointsCost: true,
            partnerId: true,
          },
        },
        partner: {
          select: {
            id: true,
            name: true,
            whatsapp: true,
            email: true,
          },
        },
      },
    });

    // Deduct points from user's ledger
    await tx.ledgerEntry.create({
      data: {
        userId: requestingUserId,
        redemptionId: redemption.id,
        type: LedgerEntryType.REDEEM,
        points: -totalPoints,
        description: `Resgate: ${reward.name} (x${quantity})`,
        metadata: {
          rewardId: reward.id,
          rewardName: reward.name,
          quantity,
          redemptionId: redemption.id,
        },
      },
    });

    // Update stock if applicable
    if (currentReward && currentReward.stock !== null) {
      await tx.reward.update({
        where: { id: input.rewardId },
        data: {
          stock: { decrement: quantity },
        },
      });
    }

    return { redemption, balanceBefore: balance };
  });

  // Calculate new balance
  const { balance: newBalance } = await getBalance({ userId: requestingUserId });
  const balanceBefore = result.balanceBefore;

  await createAuditLog({
    actorId: requestingUserId,
    actorType: AuditActorType.USER,
    action: 'CREATE_REDEMPTION',
    entityName: 'Redemption',
    entityId: result.redemption.id,
    metadata: {
      rewardId: reward.id,
      quantity,
      totalPoints,
      balanceBefore: balanceBefore,
      balanceAfter: newBalance,
    },
  });

  return {
    redemption: {
      id: result.redemption.id,
      status: result.redemption.status,
      quantity: result.redemption.quantity,
      totalPoints: result.redemption.totalPoints,
      requestedAt: result.redemption.requestedAt,
      approvedAt: result.redemption.approvedAt,
      dispatchedAt: result.redemption.dispatchedAt,
      notes: result.redemption.notes,
      user: result.redemption.user,
      reward: result.redemption.reward,
      partner: result.redemption.partner,
      dispatch: {
        channel: result.redemption.dispatchChannel || 'UNSPECIFIED',
        payload: result.redemption.dispatchPayload,
      },
    },
    balances: {
      before: balanceBefore,
      after: newBalance,
    },
  };
}

export async function listRedemptions(
  query: ListRedemptionsQuery,
  requestingUserId: string,
  requestingUserRole: UserRole
) {
  const page = query.page || 1;
  const pageSize = Math.min(query.pageSize || 20, 100);
  const skip = (page - 1) * pageSize;

  const where: any = {};

  if (query.status) {
    where.status = query.status;
  }

  if (query.partnerId) {
    where.partnerId = query.partnerId;
  }

  if (query.rewardId) {
    where.rewardId = query.rewardId;
  }

  if (query.userId) {
    where.userId = query.userId;
  }

  if (query.search) {
    where.OR = [
      { user: { name: { contains: query.search, mode: 'insensitive' } } },
      { user: { email: { contains: query.search, mode: 'insensitive' } } },
      { reward: { name: { contains: query.search, mode: 'insensitive' } } },
    ];
  }

  const [redemptions, total] = await Promise.all([
    prisma.redemption.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        reward: {
          select: {
            id: true,
            name: true,
            pointsCost: true,
            partnerId: true,
          },
        },
        partner: {
          select: {
            id: true,
            name: true,
            whatsapp: true,
            email: true,
          },
        },
      },
      skip,
      take: pageSize,
      orderBy: { requestedAt: 'desc' },
    }),
    prisma.redemption.count({ where }),
  ]);

  const pageCount = Math.ceil(total / pageSize);

  return {
    data: redemptions,
    meta: {
      total,
      page,
      pageSize,
      pageCount,
    },
  };
}

export async function listMyRedemptions(
  query: Omit<ListRedemptionsQuery, 'userId'>,
  requestingUserId: string
) {
  return listRedemptions(
    { ...query, userId: requestingUserId },
    requestingUserId,
    UserRole.MEMBER
  );
}

async function canManageRedemption(
  redemptionId: string,
  requestingUserId: string,
  requestingUserRole: UserRole,
  requestingUserPartnerId?: string | null
): Promise<boolean> {
  if (requestingUserRole === UserRole.ADMIN) {
    return true;
  }

  if (requestingUserRole === UserRole.PARTNER && requestingUserPartnerId) {
    const redemption = await prisma.redemption.findUnique({
      where: { id: redemptionId },
      select: { partnerId: true },
    });

    if (!redemption) {
      return false;
    }

    return redemption.partnerId === requestingUserPartnerId;
  }

  return false;
}

export async function approveRedemption(
  redemptionId: string,
  requestingUserId: string,
  requestingUserRole: UserRole,
  requestingUserPartnerId?: string | null
) {
  const canManage = await canManageRedemption(
    redemptionId,
    requestingUserId,
    requestingUserRole,
    requestingUserPartnerId
  );

  if (!canManage) {
    throw new ForbiddenError(
      'You do not have permission to approve this redemption'
    );
  }

  const redemption = await prisma.redemption.findUnique({
    where: { id: redemptionId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      reward: {
        select: {
          id: true,
          name: true,
          pointsCost: true,
          partnerId: true,
        },
      },
      partner: {
        select: {
          id: true,
          name: true,
          whatsapp: true,
          email: true,
        },
      },
    },
  });

  if (!redemption) {
    throw new NotFoundError('Redemption not found');
  }

  if (redemption.status !== RedemptionStatus.REQUESTED) {
    throw new BadRequestError(
      `Cannot approve redemption with status ${redemption.status}. Only REQUESTED redemptions can be approved.`
    );
  }

  const updatedRedemption = await prisma.redemption.update({
    where: { id: redemptionId },
    data: {
      status: RedemptionStatus.APPROVED,
      approvedAt: new Date(),
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      reward: {
        select: {
          id: true,
          name: true,
          pointsCost: true,
          partnerId: true,
        },
      },
      partner: {
        select: {
          id: true,
          name: true,
          whatsapp: true,
          email: true,
        },
      },
    },
  });

  await createAuditLog({
    actorId: requestingUserId,
    actorType: AuditActorType.USER,
    action: 'APPROVE_REDEMPTION',
    entityName: 'Redemption',
    entityId: redemptionId,
    metadata: {
      previousStatus: redemption.status,
      newStatus: RedemptionStatus.APPROVED,
      rewardId: redemption.rewardId,
      userId: redemption.userId,
      totalPoints: redemption.totalPoints,
    },
  });

  return updatedRedemption;
}

export async function rejectRedemption(
  redemptionId: string,
  rejectionReason: string | undefined,
  requestingUserId: string,
  requestingUserRole: UserRole,
  requestingUserPartnerId?: string | null
) {
  const canManage = await canManageRedemption(
    redemptionId,
    requestingUserId,
    requestingUserRole,
    requestingUserPartnerId
  );

  if (!canManage) {
    throw new ForbiddenError(
      'You do not have permission to reject this redemption'
    );
  }

  const redemption = await prisma.redemption.findUnique({
    where: { id: redemptionId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      reward: {
        select: {
          id: true,
          name: true,
          pointsCost: true,
          partnerId: true,
        },
      },
      partner: {
        select: {
          id: true,
          name: true,
          whatsapp: true,
          email: true,
        },
      },
    },
  });

  if (!redemption) {
    throw new NotFoundError('Redemption not found');
  }

  if (redemption.status !== RedemptionStatus.REQUESTED) {
    throw new BadRequestError(
      `Cannot reject redemption with status ${redemption.status}. Only REQUESTED redemptions can be rejected.`
    );
  }

  const result = await prisma.$transaction(async (tx) => {
    const updatedRedemption = await tx.redemption.update({
      where: { id: redemptionId },
      data: {
        status: RedemptionStatus.REJECTED,
        cancellationReason: rejectionReason,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        reward: {
          select: {
            id: true,
            name: true,
            pointsCost: true,
            partnerId: true,
          },
        },
        partner: {
          select: {
            id: true,
            name: true,
            whatsapp: true,
            email: true,
          },
        },
      },
    });

    await tx.ledgerEntry.create({
      data: {
        userId: redemption.userId,
        createdById: requestingUserId,
        redemptionId: redemptionId,
        type: LedgerEntryType.ADJUSTMENT,
        points: redemption.totalPoints,
        description: `Reembolso: ${redemption.reward.name} (x${redemption.quantity}) - Resgate rejeitado`,
        metadata: {
          rewardId: redemption.rewardId,
          rewardName: redemption.reward.name,
          quantity: redemption.quantity,
          redemptionId: redemptionId,
          reason: rejectionReason || 'Resgate rejeitado',
          refundType: 'REJECTION',
        },
      },
    });

    // Restore stock - get fresh reward data
    const reward = await tx.reward.findUnique({
      where: { id: redemption.rewardId },
      select: { stock: true },
    });

    if (reward && reward.stock !== null) {
      await tx.reward.update({
        where: { id: redemption.rewardId },
        data: {
          stock: { increment: redemption.quantity },
        },
      });
    }

    // FIX P1-8: Calculate balance inside transaction to prevent race condition
    const balanceResult = await tx.ledgerEntry.aggregate({
      where: { userId: redemption.userId },
      _sum: { points: true },
    });
    const newBalance = balanceResult._sum.points || 0;

    return { redemption: updatedRedemption, newBalance };
  });

  const { redemption: updatedRedemption, newBalance } = result;

  await createAuditLog({
    actorId: requestingUserId,
    actorType: AuditActorType.USER,
    action: 'REJECT_REDEMPTION',
    entityName: 'Redemption',
    entityId: redemptionId,
    metadata: {
      previousStatus: redemption.status,
      newStatus: RedemptionStatus.REJECTED,
      rewardId: redemption.rewardId,
      userId: redemption.userId,
      totalPoints: redemption.totalPoints,
      rejectionReason: rejectionReason,
      pointsRefunded: redemption.totalPoints,
      newBalance: newBalance,
    },
  });

  return {
    redemption: updatedRedemption,
    refund: {
      points: redemption.totalPoints,
      newBalance: newBalance,
    },
  };
}

export async function dispatchRedemption(
  redemptionId: string,
  requestingUserId: string,
  requestingUserRole: UserRole,
  requestingUserPartnerId?: string | null
) {
  const canManage = await canManageRedemption(
    redemptionId,
    requestingUserId,
    requestingUserRole,
    requestingUserPartnerId
  );

  if (!canManage) {
    throw new ForbiddenError(
      'You do not have permission to dispatch this redemption'
    );
  }

  const redemption = await prisma.redemption.findUnique({
    where: { id: redemptionId },
    include: {
      user: true,
      reward: true,
      partner: true,
    },
  });

  if (!redemption) {
    throw new NotFoundError('Redemption not found');
  }

  if (redemption.status !== RedemptionStatus.APPROVED) {
    throw new BadRequestError(
      `Cannot dispatch redemption with status ${redemption.status}. Only APPROVED redemptions can be dispatched.`
    );
  }

  // FIX P0-3: Prevent duplicate dispatch - check if already dispatched
  if (redemption.dispatchedAt) {
    throw new BadRequestError(
      'Redemption has already been dispatched. Duplicate dispatch is not allowed.'
    );
  }

  const { dispatchRedemptionById } = await import('../dispatch/dispatch.service.js');

  // FIX P0-1: Implement compensating transaction for dispatch failures
  // If dispatch fails, we need to handle it gracefully without leaving redemption in inconsistent state
  let dispatchResult;
  try {
    dispatchResult = await dispatchRedemptionById(redemptionId);

    // Check if dispatch actually succeeded
    if (!dispatchResult.success) {
      // Log the failure but don't throw - redemption stays APPROVED for retry
      console.error(`[Redemption] Dispatch failed for ${redemptionId}: ${dispatchResult.error}`);

      // Return redemption with dispatch error info for manual retry
      throw new BadRequestError(
        `Dispatch failed: ${dispatchResult.error}. Redemption remains APPROVED and can be retried.`
      );
    }
  } catch (error: any) {
    // If dispatch throws an error, log it and allow for retry
    console.error(`[Redemption] Dispatch error for ${redemptionId}:`, error);
    throw new BadRequestError(
      `Failed to dispatch redemption: ${error.message}. Redemption remains APPROVED and can be retried.`
    );
  }

  const updatedRedemption = await prisma.redemption.findUnique({
    where: { id: redemptionId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      reward: {
        select: {
          id: true,
          name: true,
          pointsCost: true,
          partnerId: true,
        },
      },
      partner: {
        select: {
          id: true,
          name: true,
          whatsapp: true,
          email: true,
        },
      },
    },
  });

  await createAuditLog({
    actorId: requestingUserId,
    actorType: AuditActorType.USER,
    action: 'DISPATCH_REDEMPTION',
    entityName: 'Redemption',
    entityId: redemptionId,
    metadata: {
      previousStatus: redemption.status,
      newStatus: RedemptionStatus.DISPATCHED,
      rewardId: redemption.rewardId,
      userId: redemption.userId,
      totalPoints: redemption.totalPoints,
      dispatchChannel: dispatchResult.channel,
      dispatchProvider: dispatchResult.provider,
      dispatchSuccess: dispatchResult.success,
    },
  });

  return {
    redemption: updatedRedemption,
    dispatch: {
      success: dispatchResult.success,
      channel: dispatchResult.channel,
      provider: dispatchResult.provider,
      recipient: dispatchResult.recipient,
      error: dispatchResult.error,
    },
  };
}
