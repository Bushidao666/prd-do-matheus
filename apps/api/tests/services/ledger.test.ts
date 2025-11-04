import { describe, it, expect, beforeEach, vi } from 'vitest';
import { LedgerService } from '../../src/services/ledger';
import { prismaMock, fixtures, createMockLedgerEntry } from '../test-utils';

describe('LedgerService', () => {
  let ledgerService: LedgerService;

  beforeEach(() => {
    ledgerService = new LedgerService(prismaMock);
    vi.clearAllMocks();
  });

  describe('createEntry', () => {
    it('should create a credit entry', async () => {
      const entryData = {
        userId: 'usr_test',
        type: 'CREDIT' as const,
        points: 1000,
        description: 'Test credit',
      };

      prismaMock.ledgerEntry.create.mockResolvedValue({
        ...fixtures.ledgerEntry.credit,
        ...entryData,
      });

      const entry = await ledgerService.createEntry(entryData);

      expect(prismaMock.ledgerEntry.create).toHaveBeenCalledWith({
        data: entryData,
      });

      expect(entry.type).toBe('CREDIT');
      expect(entry.points).toBe(1000);
    });

    it('should create a debit entry with negative points', async () => {
      const entryData = {
        userId: 'usr_test',
        type: 'DEBIT' as const,
        points: 500,
        description: 'Test debit',
      };

      prismaMock.ledgerEntry.create.mockResolvedValue({
        ...fixtures.ledgerEntry.debit,
        points: -500,
      });

      const entry = await ledgerService.createEntry(entryData);

      expect(prismaMock.ledgerEntry.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          points: -500,
        }),
      });
    });

    it('should convert positive debit points to negative', async () => {
      const entryData = {
        userId: 'usr_test',
        type: 'DEBIT' as const,
        points: 500,
        description: 'Test debit',
      };

      prismaMock.ledgerEntry.create.mockResolvedValue({
        ...fixtures.ledgerEntry.debit,
        points: -500,
      });

      await ledgerService.createEntry(entryData);

      expect(prismaMock.ledgerEntry.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          points: -500,
        }),
      });
    });

    it('should convert negative credit points to positive', async () => {
      const entryData = {
        userId: 'usr_test',
        type: 'CREDIT' as const,
        points: -1000,
        description: 'Test credit',
      };

      prismaMock.ledgerEntry.create.mockResolvedValue({
        ...fixtures.ledgerEntry.credit,
        points: 1000,
      });

      await ledgerService.createEntry(entryData);

      expect(prismaMock.ledgerEntry.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          points: 1000,
        }),
      });
    });
  });

  describe('getUserBalance', () => {
    it('should calculate user balance correctly', async () => {
      const userId = 'usr_test';

      prismaMock.ledgerEntry.aggregate.mockResolvedValueOnce({
        _sum: { points: 1500 },
        _count: { points: 0 },
        _avg: { points: null },
        _min: { points: null },
        _max: { points: null },
      });

      prismaMock.ledgerEntry.aggregate.mockResolvedValueOnce({
        _sum: { points: 2000 },
        _count: { points: 0 },
        _avg: { points: null },
        _min: { points: null },
        _max: { points: null },
      });

      prismaMock.ledgerEntry.aggregate.mockResolvedValueOnce({
        _sum: { points: -500 },
        _count: { points: 0 },
        _avg: { points: null },
        _min: { points: null },
        _max: { points: null },
      });

      const balance = await ledgerService.getUserBalance(userId);

      expect(balance.userId).toBe(userId);
      expect(balance.balance).toBe(1500);
      expect(balance.totalCredits).toBe(2000);
      expect(balance.totalDebits).toBe(500);
    });

    it('should return zero balance for user with no entries', async () => {
      prismaMock.ledgerEntry.aggregate.mockResolvedValue({
        _sum: { points: null },
        _count: { points: 0 },
        _avg: { points: null },
        _min: { points: null },
        _max: { points: null },
      });

      const balance = await ledgerService.getUserBalance('usr_new');

      expect(balance.balance).toBe(0);
      expect(balance.totalCredits).toBe(0);
      expect(balance.totalDebits).toBe(0);
    });
  });

  describe('getUserHistory', () => {
    it('should fetch user ledger history with default options', async () => {
      const userId = 'usr_test';
      const mockEntries = [
        createMockLedgerEntry(),
        createMockLedgerEntry({ id: 'ldg_2', points: -500, type: 'DEBIT' }),
      ];

      prismaMock.ledgerEntry.findMany.mockResolvedValue(mockEntries);

      const history = await ledgerService.getUserHistory({ userId });

      expect(prismaMock.ledgerEntry.findMany).toHaveBeenCalledWith({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
        skip: 0,
        include: expect.any(Object),
      });

      expect(history).toHaveLength(2);
    });

    it('should filter by entry type', async () => {
      const userId = 'usr_test';

      prismaMock.ledgerEntry.findMany.mockResolvedValue([fixtures.ledgerEntry.credit]);

      await ledgerService.getUserHistory({ userId, type: 'CREDIT' });

      expect(prismaMock.ledgerEntry.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId, type: 'CREDIT' },
        })
      );
    });

    it('should filter by date range', async () => {
      const userId = 'usr_test';
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-12-31');

      prismaMock.ledgerEntry.findMany.mockResolvedValue([]);

      await ledgerService.getUserHistory({ userId, startDate, endDate });

      expect(prismaMock.ledgerEntry.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            userId,
            createdAt: {
              gte: startDate,
              lte: endDate,
            },
          },
        })
      );
    });

    it('should respect limit and offset', async () => {
      const userId = 'usr_test';

      prismaMock.ledgerEntry.findMany.mockResolvedValue([]);

      await ledgerService.getUserHistory({ userId, limit: 10, offset: 20 });

      expect(prismaMock.ledgerEntry.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          take: 10,
          skip: 20,
        })
      );
    });
  });

  describe('creditPoints', () => {
    it('should credit points to user', async () => {
      const userId = 'usr_test';
      const points = 1000;
      const description = 'Bonus points';

      prismaMock.ledgerEntry.create.mockResolvedValue({
        ...fixtures.ledgerEntry.credit,
        points,
        description,
      });

      const entry = await ledgerService.creditPoints(userId, points, description);

      expect(entry.type).toBe('CREDIT');
      expect(entry.points).toBe(points);
    });

    it('should throw error for non-positive credit amount', async () => {
      await expect(
        ledgerService.creditPoints('usr_test', 0, 'Invalid')
      ).rejects.toThrow('Credit amount must be positive');

      await expect(
        ledgerService.creditPoints('usr_test', -100, 'Invalid')
      ).rejects.toThrow('Credit amount must be positive');
    });
  });

  describe('debitPoints', () => {
    it('should debit points from user with sufficient balance', async () => {
      const userId = 'usr_test';
      const points = 500;

      // Mock balance check
      prismaMock.ledgerEntry.aggregate.mockResolvedValue({
        _sum: { points: 1000 },
        _count: { points: 0 },
        _avg: { points: null },
        _min: { points: null },
        _max: { points: null },
      });

      prismaMock.ledgerEntry.create.mockResolvedValue({
        ...fixtures.ledgerEntry.debit,
        points: -points,
      });

      const entry = await ledgerService.debitPoints(userId, points, 'Purchase');

      expect(entry.type).toBe('DEBIT');
    });

    it('should throw error for insufficient balance', async () => {
      const userId = 'usr_test';

      // Mock balance check showing insufficient balance
      prismaMock.ledgerEntry.aggregate.mockResolvedValue({
        _sum: { points: 100 },
        _count: { points: 0 },
        _avg: { points: null },
        _min: { points: null },
        _max: { points: null },
      });

      await expect(
        ledgerService.debitPoints(userId, 500, 'Purchase')
      ).rejects.toThrow('Insufficient balance');
    });

    it('should throw error for non-positive debit amount', async () => {
      await expect(
        ledgerService.debitPoints('usr_test', 0, 'Invalid')
      ).rejects.toThrow('Debit amount must be positive');
    });
  });

  describe('reverseEntry', () => {
    it('should create reversal entry with opposite points', async () => {
      const originalEntry = {
        ...fixtures.ledgerEntry.credit,
        points: 1000,
      };

      prismaMock.ledgerEntry.findUnique.mockResolvedValue(originalEntry);
      prismaMock.ledgerEntry.create.mockResolvedValue({
        ...fixtures.ledgerEntry.debit,
        type: 'REVERSAL',
        points: -1000,
      });

      const reversal = await ledgerService.reverseEntry(
        originalEntry.id,
        'Error correction'
      );

      expect(prismaMock.ledgerEntry.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          type: 'REVERSAL',
          points: -1000,
          metadata: expect.objectContaining({
            originalEntryId: originalEntry.id,
          }),
        }),
      });
    });

    it('should throw error if original entry not found', async () => {
      prismaMock.ledgerEntry.findUnique.mockResolvedValue(null);

      await expect(
        ledgerService.reverseEntry('nonexistent', 'Reason')
      ).rejects.toThrow('Original entry not found');
    });
  });

  describe('adjustBalance', () => {
    it('should create adjustment entry', async () => {
      const userId = 'usr_test';
      const points = 100;
      const reason = 'Manual correction';
      const createdById = 'usr_admin';

      prismaMock.ledgerEntry.create.mockResolvedValue({
        ...fixtures.ledgerEntry.credit,
        type: 'ADJUSTMENT',
        points,
      });

      const entry = await ledgerService.adjustBalance(userId, points, reason, createdById);

      expect(prismaMock.ledgerEntry.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          type: 'ADJUSTMENT',
          points,
          createdById,
        }),
      });
    });
  });

  describe('bulkCreditPoints', () => {
    it('should create multiple credit entries', async () => {
      const entries = [
        { userId: 'usr_1', points: 100, description: 'Bonus 1' },
        { userId: 'usr_2', points: 200, description: 'Bonus 2' },
      ];

      prismaMock.ledgerEntry.create
        .mockResolvedValueOnce(createMockLedgerEntry({ userId: 'usr_1', points: 100 }))
        .mockResolvedValueOnce(createMockLedgerEntry({ userId: 'usr_2', points: 200 }));

      const result = await ledgerService.bulkCreditPoints(entries);

      expect(result).toHaveLength(2);
      expect(prismaMock.ledgerEntry.create).toHaveBeenCalledTimes(2);
    });

    it('should throw error for invalid points in bulk operation', async () => {
      const entries = [
        { userId: 'usr_1', points: 100, description: 'Valid' },
        { userId: 'usr_2', points: -50, description: 'Invalid' },
      ];

      prismaMock.ledgerEntry.create.mockResolvedValue(
        createMockLedgerEntry({ userId: 'usr_1', points: 100 })
      );

      await expect(ledgerService.bulkCreditPoints(entries)).rejects.toThrow(
        'Invalid points amount for user usr_2'
      );
    });
  });

  describe('getBalanceSummary', () => {
    it('should return balance map for multiple users', async () => {
      const userIds = ['usr_1', 'usr_2'];

      prismaMock.ledgerEntry.aggregate
        .mockResolvedValueOnce({
          _sum: { points: 1000 },
          _count: { points: 0 },
          _avg: { points: null },
          _min: { points: null },
          _max: { points: null },
        })
        .mockResolvedValueOnce({
          _sum: { points: null },
          _count: { points: 0 },
          _avg: { points: null },
          _min: { points: null },
          _max: { points: null },
        })
        .mockResolvedValueOnce({
          _sum: { points: null },
          _count: { points: 0 },
          _avg: { points: null },
          _min: { points: null },
          _max: { points: null },
        })
        .mockResolvedValueOnce({
          _sum: { points: 500 },
          _count: { points: 0 },
          _avg: { points: null },
          _min: { points: null },
          _max: { points: null },
        })
        .mockResolvedValueOnce({
          _sum: { points: null },
          _count: { points: 0 },
          _avg: { points: null },
          _min: { points: null },
          _max: { points: null },
        })
        .mockResolvedValueOnce({
          _sum: { points: null },
          _count: { points: 0 },
          _avg: { points: null },
          _min: { points: null },
          _max: { points: null },
        });

      const balances = await ledgerService.getBalanceSummary(userIds);

      expect(balances.size).toBe(2);
      expect(balances.get('usr_1')).toBe(1000);
      expect(balances.get('usr_2')).toBe(500);
    });
  });

  describe('getTopBalances', () => {
    it('should return top users by balance', async () => {
      const mockResult = [
        { userId: 'usr_1', _sum: { points: 5000 } },
        { userId: 'usr_2', _sum: { points: 3000 } },
        { userId: 'usr_3', _sum: { points: 1000 } },
      ];

      prismaMock.ledgerEntry.groupBy.mockResolvedValue(mockResult as any);

      const topBalances = await ledgerService.getTopBalances(3);

      expect(topBalances).toEqual([
        { userId: 'usr_1', balance: 5000 },
        { userId: 'usr_2', balance: 3000 },
        { userId: 'usr_3', balance: 1000 },
      ]);

      expect(prismaMock.ledgerEntry.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({
          take: 3,
        })
      );
    });
  });

  describe('getEntryById', () => {
    it('should return entry with relations', async () => {
      const entryId = 'ldg_test';

      prismaMock.ledgerEntry.findUnique.mockResolvedValue({
        ...fixtures.ledgerEntry.credit,
        user: fixtures.user.member,
        createdBy: fixtures.user.admin,
        redemption: null,
      } as any);

      const entry = await ledgerService.getEntryById(entryId);

      expect(prismaMock.ledgerEntry.findUnique).toHaveBeenCalledWith({
        where: { id: entryId },
        include: expect.objectContaining({
          user: true,
          createdBy: true,
        }),
      });

      expect(entry).toBeDefined();
    });

    it('should return null if entry not found', async () => {
      prismaMock.ledgerEntry.findUnique.mockResolvedValue(null);

      const entry = await ledgerService.getEntryById('nonexistent');

      expect(entry).toBeNull();
    });
  });
});
