import { PrismaClient } from '@prisma/client';
import { vi } from 'vitest';

// Create a mock Prisma client
export const prismaMock = {
  user: {
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    count: vi.fn(),
  },
  partner: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  reward: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  redemption: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    count: vi.fn(),
  },
  ledgerEntry: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    aggregate: vi.fn(),
    groupBy: vi.fn(),
  },
  refreshToken: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    deleteMany: vi.fn(),
  },
  $transaction: vi.fn(),
} as unknown as PrismaClient;

// Test fixtures
export const fixtures = {
  user: {
    admin: {
      id: 'usr_admin_test',
      name: 'Admin Test',
      cpf: '12345678901',
      email: 'admin@test.com',
      passwordHash: '$2a$10$YourHashedPasswordHere',
      phone: '11987654321',
      address: 'Test Address',
      partnerId: null,
      role: 'ADMIN' as const,
      status: 'ACTIVE' as const,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    member: {
      id: 'usr_member_test',
      name: 'Member Test',
      cpf: '98765432109',
      email: 'member@test.com',
      passwordHash: '$2a$10$YourHashedPasswordHere',
      phone: '11987654322',
      address: 'Test Address 2',
      partnerId: 'prt_test',
      role: 'MEMBER' as const,
      status: 'ACTIVE' as const,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    partner: {
      id: 'usr_partner_test',
      name: 'Partner Test',
      cpf: '11122233344',
      email: 'partner@test.com',
      passwordHash: '$2a$10$YourHashedPasswordHere',
      phone: '11987654323',
      address: 'Test Address 3',
      partnerId: 'prt_test',
      role: 'PARTNER' as const,
      status: 'ACTIVE' as const,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
  },
  partner: {
    active: {
      id: 'prt_test',
      name: 'Test Partner',
      tradeName: 'Test Trade',
      description: 'Test Description',
      responsibleName: 'John Doe',
      email: 'partner@company.com',
      phone: '11987654321',
      whatsapp: '11987654321',
      address: 'Partner Address',
      logoUrl: 'https://example.com/logo.png',
      status: 'ACTIVE' as const,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
  },
  reward: {
    active: {
      id: 'rwd_test',
      partnerId: 'prt_test',
      name: 'Test Reward',
      description: 'Test reward description',
      imageUrl: 'https://example.com/reward.png',
      category: 'Electronics',
      pointsCost: 1000,
      stock: 50,
      status: 'ACTIVE' as const,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
  },
  redemption: {
    pending: {
      id: 'rdm_test',
      userId: 'usr_member_test',
      rewardId: 'rwd_test',
      partnerId: 'prt_test',
      quantity: 1,
      totalPoints: 1000,
      status: 'PENDING' as const,
      dispatchChannel: null,
      dispatchPayload: null,
      notes: null,
      cancellationReason: null,
      requestedAt: new Date('2024-01-01'),
      approvedAt: null,
      dispatchedAt: null,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
  },
  ledgerEntry: {
    credit: {
      id: 'ldg_test_credit',
      userId: 'usr_member_test',
      createdById: 'usr_admin_test',
      redemptionId: null,
      importBatchId: null,
      type: 'CREDIT' as const,
      points: 1000,
      description: 'Test credit',
      metadata: null,
      createdAt: new Date('2024-01-01'),
    },
    debit: {
      id: 'ldg_test_debit',
      userId: 'usr_member_test',
      createdById: null,
      redemptionId: 'rdm_test',
      importBatchId: null,
      type: 'DEBIT' as const,
      points: -500,
      description: 'Test debit',
      metadata: null,
      createdAt: new Date('2024-01-01'),
    },
  },
  refreshToken: {
    valid: {
      id: 'rft_test',
      userId: 'usr_member_test',
      tokenId: 'token_id_test',
      tokenHash: 'token_hash_test',
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      createdAt: new Date('2024-01-01'),
      revokedAt: null,
      replacedByTokenId: null,
    },
  },
};

// Helper functions for tests
export function createMockUser(overrides = {}) {
  return {
    ...fixtures.user.member,
    ...overrides,
  };
}

export function createMockLedgerEntry(overrides = {}) {
  return {
    ...fixtures.ledgerEntry.credit,
    ...overrides,
  };
}

export function createMockRedemption(overrides = {}) {
  return {
    ...fixtures.redemption.pending,
    ...overrides,
  };
}

export function createMockReward(overrides = {}) {
  return {
    ...fixtures.reward.active,
    ...overrides,
  };
}

export function createMockPartner(overrides = {}) {
  return {
    ...fixtures.partner.active,
    ...overrides,
  };
}

// Calculate user balance from ledger entries
export function calculateBalance(entries: Array<{ points: number }>) {
  return entries.reduce((sum, entry) => sum + entry.points, 0);
}
