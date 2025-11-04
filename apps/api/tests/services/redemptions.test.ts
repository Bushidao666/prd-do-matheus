import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RedemptionService } from '../../src/services/redemptions';
import { prismaMock, fixtures, createMockRedemption, createMockReward } from '../test-utils';

describe('RedemptionService', () => {
  let redemptionService: RedemptionService;
  let mockLedgerService: any;

  beforeEach(() => {
    mockLedgerService = {
      getUserBalance: vi.fn(),
      debitPoints: vi.fn(),
      creditPoints: vi.fn(),
    };

    redemptionService = new RedemptionService(prismaMock, mockLedgerService);
    vi.clearAllMocks();
  });

  describe('create', () => {
    it('should create a redemption with sufficient balance', async () => {
      const redemptionData = {
        userId: 'usr_test',
        rewardId: 'rwd_test',
        quantity: 1,
        notes: 'Test redemption',
      };

      const mockReward = createMockReward({ pointsCost: 1000, stock: 10 });

      prismaMock.reward.findUnique.mockResolvedValue(mockReward);
      mockLedgerService.getUserBalance.mockResolvedValue({ balance: 2000 });

      prismaMock.$transaction.mockImplementation(async (callback) => {
        return callback(prismaMock);
      });

      const mockRedemption = createMockRedemption({
        ...redemptionData,
        totalPoints: 1000,
      });

      prismaMock.redemption.create.mockResolvedValue(mockRedemption);
      prismaMock.reward.update.mockResolvedValue(mockReward);
      mockLedgerService.debitPoints.mockResolvedValue({});

      const redemption = await redemptionService.create(redemptionData);

      expect(prismaMock.reward.findUnique).toHaveBeenCalledWith({
        where: { id: redemptionData.rewardId },
      });

      expect(mockLedgerService.getUserBalance).toHaveBeenCalledWith(redemptionData.userId);
    });

    it('should throw error if reward not found', async () => {
      prismaMock.reward.findUnique.mockResolvedValue(null);

      await expect(
        redemptionService.create({
          userId: 'usr_test',
          rewardId: 'nonexistent',
        })
      ).rejects.toThrow('Reward not found');
    });

    it('should throw error if reward is not active', async () => {
      const inactiveReward = createMockReward({ status: 'INACTIVE' });
      prismaMock.reward.findUnique.mockResolvedValue(inactiveReward);

      await expect(
        redemptionService.create({
          userId: 'usr_test',
          rewardId: 'rwd_test',
        })
      ).rejects.toThrow('Reward is not available');
    });

    it('should throw error if insufficient stock', async () => {
      const lowStockReward = createMockReward({ stock: 1 });
      prismaMock.reward.findUnique.mockResolvedValue(lowStockReward);

      await expect(
        redemptionService.create({
          userId: 'usr_test',
          rewardId: 'rwd_test',
          quantity: 5,
        })
      ).rejects.toThrow('Insufficient stock');
    });

    it('should throw error if insufficient points balance', async () => {
      const mockReward = createMockReward({ pointsCost: 1000 });
      prismaMock.reward.findUnique.mockResolvedValue(mockReward);

      mockLedgerService.getUserBalance.mockResolvedValue({ balance: 500 });

      await expect(
        redemptionService.create({
          userId: 'usr_test',
          rewardId: 'rwd_test',
        })
      ).rejects.toThrow('Insufficient points balance');
    });

    it('should handle multiple quantity redemption', async () => {
      const mockReward = createMockReward({ pointsCost: 100, stock: 10 });
      const quantity = 3;

      prismaMock.reward.findUnique.mockResolvedValue(mockReward);
      mockLedgerService.getUserBalance.mockResolvedValue({ balance: 500 });

      prismaMock.$transaction.mockImplementation(async (callback) => {
        return callback(prismaMock);
      });

      prismaMock.redemption.create.mockResolvedValue(
        createMockRedemption({ quantity, totalPoints: 300 })
      );
      prismaMock.reward.update.mockResolvedValue(mockReward);
      mockLedgerService.debitPoints.mockResolvedValue({});

      const redemption = await redemptionService.create({
        userId: 'usr_test',
        rewardId: 'rwd_test',
        quantity,
      });

      expect(prismaMock.redemption.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          quantity: 3,
          totalPoints: 300,
        }),
      });
    });
  });

  describe('getById', () => {
    it('should return redemption with relations', async () => {
      const redemptionId = 'rdm_test';

      prismaMock.redemption.findUnique.mockResolvedValue({
        ...fixtures.redemption.pending,
        user: fixtures.user.member,
        reward: fixtures.reward.active,
        partner: fixtures.partner.active,
        ledgerEntries: [],
      } as any);

      const redemption = await redemptionService.getById(redemptionId);

      expect(prismaMock.redemption.findUnique).toHaveBeenCalledWith({
        where: { id: redemptionId },
        include: expect.objectContaining({
          user: true,
          reward: true,
          partner: true,
          ledgerEntries: true,
        }),
      });

      expect(redemption).toBeDefined();
    });

    it('should return null if redemption not found', async () => {
      prismaMock.redemption.findUnique.mockResolvedValue(null);

      const redemption = await redemptionService.getById('nonexistent');

      expect(redemption).toBeNull();
    });
  });

  describe('list', () => {
    it('should list redemptions with default filters', async () => {
      prismaMock.redemption.findMany.mockResolvedValue([fixtures.redemption.pending] as any);

      const redemptions = await redemptionService.list();

      expect(prismaMock.redemption.findMany).toHaveBeenCalledWith({
        where: {},
        include: expect.any(Object),
        orderBy: { requestedAt: 'desc' },
        take: 50,
        skip: 0,
      });

      expect(redemptions).toHaveLength(1);
    });

    it('should filter by userId', async () => {
      const userId = 'usr_test';

      prismaMock.redemption.findMany.mockResolvedValue([]);

      await redemptionService.list({ userId });

      expect(prismaMock.redemption.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId },
        })
      );
    });

    it('should filter by status', async () => {
      prismaMock.redemption.findMany.mockResolvedValue([]);

      await redemptionService.list({ status: 'PENDING' });

      expect(prismaMock.redemption.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { status: 'PENDING' },
        })
      );
    });

    it('should filter by date range', async () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-12-31');

      prismaMock.redemption.findMany.mockResolvedValue([]);

      await redemptionService.list({ startDate, endDate });

      expect(prismaMock.redemption.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            requestedAt: {
              gte: startDate,
              lte: endDate,
            },
          },
        })
      );
    });
  });

  describe('updateStatus', () => {
    it('should update redemption status', async () => {
      const redemptionId = 'rdm_test';

      prismaMock.redemption.findUnique.mockResolvedValue(fixtures.redemption.pending);
      prismaMock.redemption.update.mockResolvedValue({
        ...fixtures.redemption.pending,
        status: 'APPROVED',
        approvedAt: new Date(),
      });

      const updated = await redemptionService.updateStatus(redemptionId, {
        status: 'APPROVED',
      });

      expect(prismaMock.redemption.update).toHaveBeenCalledWith({
        where: { id: redemptionId },
        data: expect.objectContaining({
          status: 'APPROVED',
          approvedAt: expect.any(Date),
        }),
      });
    });

    it('should set dispatchedAt when status is DISPATCHED', async () => {
      prismaMock.redemption.findUnique.mockResolvedValue(fixtures.redemption.pending);
      prismaMock.redemption.update.mockResolvedValue({
        ...fixtures.redemption.pending,
        status: 'DISPATCHED',
        dispatchedAt: new Date(),
      });

      await redemptionService.updateStatus('rdm_test', { status: 'DISPATCHED' });

      expect(prismaMock.redemption.update).toHaveBeenCalledWith({
        where: { id: 'rdm_test' },
        data: expect.objectContaining({
          dispatchedAt: expect.any(Date),
        }),
      });
    });

    it('should throw error if redemption not found', async () => {
      prismaMock.redemption.findUnique.mockResolvedValue(null);

      await expect(
        redemptionService.updateStatus('nonexistent', { status: 'APPROVED' })
      ).rejects.toThrow('Redemption not found');
    });
  });

  describe('approve', () => {
    it('should approve redemption', async () => {
      prismaMock.redemption.findUnique.mockResolvedValue(fixtures.redemption.pending);
      prismaMock.redemption.update.mockResolvedValue({
        ...fixtures.redemption.pending,
        status: 'APPROVED',
      });

      const redemption = await redemptionService.approve('rdm_test');

      expect(prismaMock.redemption.update).toHaveBeenCalledWith({
        where: { id: 'rdm_test' },
        data: expect.objectContaining({
          status: 'APPROVED',
        }),
      });
    });
  });

  describe('dispatch', () => {
    it('should dispatch redemption with channel and payload', async () => {
      const payload = { phone: '11987654321', message: 'Your reward is ready!' };

      prismaMock.redemption.findUnique.mockResolvedValue(fixtures.redemption.pending);
      prismaMock.redemption.update.mockResolvedValue({
        ...fixtures.redemption.pending,
        status: 'DISPATCHED',
        dispatchChannel: 'WHATSAPP',
        dispatchPayload: payload,
      });

      const redemption = await redemptionService.dispatch('rdm_test', 'WHATSAPP', payload);

      expect(prismaMock.redemption.update).toHaveBeenCalledWith({
        where: { id: 'rdm_test' },
        data: expect.objectContaining({
          status: 'DISPATCHED',
          dispatchChannel: 'WHATSAPP',
          dispatchPayload: payload,
        }),
      });
    });
  });

  describe('complete', () => {
    it('should mark redemption as completed', async () => {
      prismaMock.redemption.findUnique.mockResolvedValue(fixtures.redemption.pending);
      prismaMock.redemption.update.mockResolvedValue({
        ...fixtures.redemption.pending,
        status: 'COMPLETED',
      });

      await redemptionService.complete('rdm_test');

      expect(prismaMock.redemption.update).toHaveBeenCalledWith({
        where: { id: 'rdm_test' },
        data: expect.objectContaining({
          status: 'COMPLETED',
        }),
      });
    });
  });

  describe('cancel', () => {
    it('should cancel redemption and restore stock and points', async () => {
      const redemption = {
        ...fixtures.redemption.pending,
        reward: fixtures.reward.active,
      };

      prismaMock.redemption.findUnique.mockResolvedValue(redemption as any);

      prismaMock.$transaction.mockImplementation(async (callback) => {
        return callback(prismaMock);
      });

      prismaMock.redemption.update.mockResolvedValue({
        ...redemption,
        status: 'CANCELLED',
        cancellationReason: 'User requested',
      });

      prismaMock.reward.update.mockResolvedValue(fixtures.reward.active);
      mockLedgerService.creditPoints.mockResolvedValue({});

      const cancelled = await redemptionService.cancel('rdm_test', 'User requested');

      expect(prismaMock.redemption.update).toHaveBeenCalled();
      expect(prismaMock.reward.update).toHaveBeenCalledWith({
        where: { id: redemption.rewardId },
        data: { stock: { increment: redemption.quantity } },
      });

      expect(mockLedgerService.creditPoints).toHaveBeenCalledWith(
        redemption.userId,
        redemption.totalPoints,
        expect.stringContaining('Cancellation')
      );
    });

    it('should throw error when cancelling completed redemption', async () => {
      prismaMock.redemption.findUnique.mockResolvedValue({
        ...fixtures.redemption.pending,
        status: 'COMPLETED',
        reward: fixtures.reward.active,
      } as any);

      await expect(redemptionService.cancel('rdm_test', 'Test')).rejects.toThrow(
        'Cannot cancel completed redemption'
      );
    });

    it('should throw error if redemption not found', async () => {
      prismaMock.redemption.findUnique.mockResolvedValue(null);

      await expect(redemptionService.cancel('nonexistent', 'Test')).rejects.toThrow(
        'Redemption not found'
      );
    });
  });

  describe('getUserRedemptions', () => {
    it('should get user redemptions with limit', async () => {
      const userId = 'usr_test';

      prismaMock.redemption.findMany.mockResolvedValue([fixtures.redemption.pending] as any);

      const redemptions = await redemptionService.getUserRedemptions(userId, 5);

      expect(prismaMock.redemption.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId },
          take: 5,
        })
      );
    });
  });

  describe('getPendingRedemptions', () => {
    it('should get all pending redemptions', async () => {
      prismaMock.redemption.findMany.mockResolvedValue([fixtures.redemption.pending] as any);

      const redemptions = await redemptionService.getPendingRedemptions(20);

      expect(prismaMock.redemption.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { status: 'PENDING' },
          take: 20,
        })
      );
    });
  });

  describe('getRedemptionStats', () => {
    it('should return redemption statistics', async () => {
      prismaMock.redemption.count
        .mockResolvedValueOnce(100) // total
        .mockResolvedValueOnce(10) // pending
        .mockResolvedValueOnce(20) // approved
        .mockResolvedValueOnce(30) // dispatched
        .mockResolvedValueOnce(35) // completed
        .mockResolvedValueOnce(5); // cancelled

      const stats = await redemptionService.getRedemptionStats();

      expect(stats).toEqual({
        total: 100,
        pending: 10,
        approved: 20,
        dispatched: 30,
        completed: 35,
        cancelled: 5,
      });

      expect(prismaMock.redemption.count).toHaveBeenCalledTimes(6);
    });

    it('should filter stats by partnerId', async () => {
      const partnerId = 'prt_test';

      prismaMock.redemption.count.mockResolvedValue(0);

      await redemptionService.getRedemptionStats(partnerId);

      expect(prismaMock.redemption.count).toHaveBeenCalledWith({
        where: { partnerId },
      });
    });
  });
});
