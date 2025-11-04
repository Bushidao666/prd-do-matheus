import type {
  User,
  Partner,
  Reward,
  Redemption,
  LedgerEntry,
  UserRole,
  UserStatus,
  RewardStatus,
  PartnerStatus,
  RedemptionStatus,
} from '@/lib/api/types'
import type { AuthUser, LoginResponse, AuthTokens } from '@/lib/auth/types'

// User fixtures
export const userFixtures = {
  admin: {
    id: 'admin-1',
    name: 'Admin User',
    cpf: '111.111.111-11',
    email: 'admin@example.com',
    phone: '(11) 11111-1111',
    address: 'Admin Street, 100',
    role: 'ADMIN' as UserRole,
    status: 'ACTIVE' as UserStatus,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
  } as User,

  member: {
    id: 'member-1',
    name: 'Member User',
    cpf: '222.222.222-22',
    email: 'member@example.com',
    phone: '(11) 22222-2222',
    address: 'Member Street, 200',
    role: 'MEMBER' as UserRole,
    status: 'ACTIVE' as UserStatus,
    createdAt: '2025-01-02T00:00:00Z',
    updatedAt: '2025-01-02T00:00:00Z',
  } as User,

  partner: {
    id: 'partner-user-1',
    name: 'Partner User',
    cpf: '333.333.333-33',
    email: 'partner@example.com',
    phone: '(11) 33333-3333',
    address: 'Partner Street, 300',
    role: 'PARTNER' as UserRole,
    status: 'ACTIVE' as UserStatus,
    createdAt: '2025-01-03T00:00:00Z',
    updatedAt: '2025-01-03T00:00:00Z',
  } as User,

  suspended: {
    id: 'suspended-1',
    name: 'Suspended User',
    cpf: '444.444.444-44',
    email: 'suspended@example.com',
    phone: null,
    address: null,
    role: 'MEMBER' as UserRole,
    status: 'SUSPENDED' as UserStatus,
    createdAt: '2025-01-04T00:00:00Z',
    updatedAt: '2025-01-04T00:00:00Z',
  } as User,
}

// Partner fixtures
export const partnerFixtures = {
  active: {
    id: 'partner-1',
    name: 'Active Partner',
    tradeName: 'Active Partner Inc',
    description: 'A very active partner',
    responsibleName: 'John Doe',
    email: 'contact@activepartner.com',
    phone: '(11) 44444-4444',
    whatsapp: '(11) 44444-4444',
    address: 'Partner HQ, 400',
    logoUrl: 'https://example.com/logo1.png',
    status: 'ACTIVE' as PartnerStatus,
    createdAt: '2025-01-05T00:00:00Z',
    updatedAt: '2025-01-05T00:00:00Z',
  } as Partner,

  inactive: {
    id: 'partner-2',
    name: 'Inactive Partner',
    tradeName: 'Inactive Partner Ltd',
    description: 'Currently inactive',
    responsibleName: 'Jane Smith',
    email: 'contact@inactivepartner.com',
    phone: '(11) 55555-5555',
    whatsapp: null,
    address: null,
    logoUrl: null,
    status: 'INACTIVE' as PartnerStatus,
    createdAt: '2025-01-06T00:00:00Z',
    updatedAt: '2025-01-06T00:00:00Z',
  } as Partner,
}

// Reward fixtures
export const rewardFixtures = {
  active: {
    id: 'reward-1',
    partnerId: 'partner-1',
    name: 'Active Reward',
    description: 'A great reward',
    imageUrl: 'https://example.com/reward1.png',
    category: 'Electronics',
    pointsCost: 100,
    stock: 50,
    status: 'ACTIVE' as RewardStatus,
    createdAt: '2025-01-07T00:00:00Z',
    updatedAt: '2025-01-07T00:00:00Z',
  } as Reward,

  outOfStock: {
    id: 'reward-2',
    partnerId: 'partner-1',
    name: 'Out of Stock Reward',
    description: 'No more available',
    imageUrl: 'https://example.com/reward2.png',
    category: 'Electronics',
    pointsCost: 200,
    stock: 0,
    status: 'OUT_OF_STOCK' as RewardStatus,
    createdAt: '2025-01-08T00:00:00Z',
    updatedAt: '2025-01-08T00:00:00Z',
  } as Reward,

  expensive: {
    id: 'reward-3',
    partnerId: 'partner-2',
    name: 'Expensive Reward',
    description: 'High value item',
    imageUrl: 'https://example.com/reward3.png',
    category: 'Premium',
    pointsCost: 1000,
    stock: 10,
    status: 'ACTIVE' as RewardStatus,
    createdAt: '2025-01-09T00:00:00Z',
    updatedAt: '2025-01-09T00:00:00Z',
  } as Reward,
}

// Redemption fixtures
export const redemptionFixtures = {
  requested: {
    id: 'redemption-1',
    userId: 'member-1',
    rewardId: 'reward-1',
    partnerId: 'partner-1',
    quantity: 1,
    totalPoints: 100,
    status: 'REQUESTED' as RedemptionStatus,
    requestedAt: '2025-01-10T00:00:00Z',
    approvedAt: null,
    dispatchedAt: null,
    cancellationReason: null,
    dispatchChannel: null,
    notes: null,
    user: {
      id: 'member-1',
      name: 'Member User',
      email: 'member@example.com',
    },
    reward: {
      id: 'reward-1',
      name: 'Active Reward',
      pointsCost: 100,
      partnerId: 'partner-1',
    },
    partner: {
      id: 'partner-1',
      name: 'Active Partner',
      whatsapp: '(11) 44444-4444',
      email: 'contact@activepartner.com',
    },
  } as Redemption,

  approved: {
    id: 'redemption-2',
    userId: 'member-1',
    rewardId: 'reward-1',
    partnerId: 'partner-1',
    quantity: 2,
    totalPoints: 200,
    status: 'APPROVED' as RedemptionStatus,
    requestedAt: '2025-01-11T00:00:00Z',
    approvedAt: '2025-01-11T01:00:00Z',
    dispatchedAt: null,
    cancellationReason: null,
    dispatchChannel: null,
    notes: null,
    user: {
      id: 'member-1',
      name: 'Member User',
      email: 'member@example.com',
    },
    reward: {
      id: 'reward-1',
      name: 'Active Reward',
      pointsCost: 100,
      partnerId: 'partner-1',
    },
    partner: {
      id: 'partner-1',
      name: 'Active Partner',
      whatsapp: '(11) 44444-4444',
      email: 'contact@activepartner.com',
    },
  } as Redemption,

  dispatched: {
    id: 'redemption-3',
    userId: 'member-1',
    rewardId: 'reward-1',
    partnerId: 'partner-1',
    quantity: 1,
    totalPoints: 100,
    status: 'DISPATCHED' as RedemptionStatus,
    requestedAt: '2025-01-12T00:00:00Z',
    approvedAt: '2025-01-12T01:00:00Z',
    dispatchedAt: '2025-01-12T02:00:00Z',
    cancellationReason: null,
    dispatchChannel: 'WHATSAPP',
    notes: 'Dispatched via WhatsApp',
    user: {
      id: 'member-1',
      name: 'Member User',
      email: 'member@example.com',
    },
    reward: {
      id: 'reward-1',
      name: 'Active Reward',
      pointsCost: 100,
      partnerId: 'partner-1',
    },
    partner: {
      id: 'partner-1',
      name: 'Active Partner',
      whatsapp: '(11) 44444-4444',
      email: 'contact@activepartner.com',
    },
  } as Redemption,

  rejected: {
    id: 'redemption-4',
    userId: 'member-1',
    rewardId: 'reward-2',
    partnerId: 'partner-1',
    quantity: 1,
    totalPoints: 200,
    status: 'REJECTED' as RedemptionStatus,
    requestedAt: '2025-01-13T00:00:00Z',
    approvedAt: null,
    dispatchedAt: null,
    cancellationReason: 'Out of stock',
    dispatchChannel: null,
    notes: null,
    user: {
      id: 'member-1',
      name: 'Member User',
      email: 'member@example.com',
    },
    reward: {
      id: 'reward-2',
      name: 'Out of Stock Reward',
      pointsCost: 200,
      partnerId: 'partner-1',
    },
    partner: {
      id: 'partner-1',
      name: 'Active Partner',
      whatsapp: '(11) 44444-4444',
      email: 'contact@activepartner.com',
    },
  } as Redemption,
}

// Ledger entry fixtures
export const ledgerFixtures = {
  earn: {
    id: 'ledger-1',
    userId: 'member-1',
    createdById: 'admin-1',
    redemptionId: null,
    importBatchId: null,
    type: 'EARN',
    points: 100,
    description: 'Manual points addition',
    metadata: null,
    createdAt: '2025-01-14T00:00:00Z',
  } as LedgerEntry,

  redeem: {
    id: 'ledger-2',
    userId: 'member-1',
    createdById: null,
    redemptionId: 'redemption-1',
    importBatchId: null,
    type: 'REDEEM',
    points: -100,
    description: 'Reward redemption',
    metadata: null,
    createdAt: '2025-01-15T00:00:00Z',
  } as LedgerEntry,

  adjustment: {
    id: 'ledger-3',
    userId: 'member-1',
    createdById: 'admin-1',
    redemptionId: null,
    importBatchId: null,
    type: 'ADJUSTMENT',
    points: -50,
    description: 'Balance correction',
    metadata: { reason: 'System error correction' },
    createdAt: '2025-01-16T00:00:00Z',
  } as LedgerEntry,
}

// Pagination metadata fixtures
export const paginationFixtures = {
  firstPage: {
    total: 100,
    page: 1,
    pageSize: 10,
    totalPages: 10,
  },
  lastPage: {
    total: 100,
    page: 10,
    pageSize: 10,
    totalPages: 10,
  },
  empty: {
    total: 0,
    page: 1,
    pageSize: 10,
    totalPages: 0,
  },
}

// Auth fixtures
export const authUserFixtures = {
  admin: {
    id: 'admin-1',
    name: 'Admin User',
    email: 'admin@example.com',
    role: 'ADMIN',
    status: 'ACTIVE',
  } as AuthUser,

  member: {
    id: 'member-1',
    name: 'Member User',
    email: 'member@example.com',
    role: 'MEMBER',
    status: 'ACTIVE',
  } as AuthUser,

  partner: {
    id: 'partner-user-1',
    name: 'Partner User',
    email: 'partner@example.com',
    role: 'PARTNER',
    status: 'ACTIVE',
  } as AuthUser,

  suspended: {
    id: 'suspended-1',
    name: 'Suspended User',
    email: 'suspended@example.com',
    role: 'MEMBER',
    status: 'SUSPENDED',
  } as AuthUser,
}

export const authTokensFixture: AuthTokens = {
  accessToken: 'mock-access-token',
  refreshToken: 'mock-refresh-token',
  tokenType: 'Bearer',
  expiresIn: 3600,
  refreshTokenExpiresIn: 86400,
}

export const loginResponseFixtures = {
  admin: {
    sessionId: 'session-admin-1',
    tokens: authTokensFixture,
    user: authUserFixtures.admin,
  } as LoginResponse,

  member: {
    sessionId: 'session-member-1',
    tokens: authTokensFixture,
    user: authUserFixtures.member,
  } as LoginResponse,

  partner: {
    sessionId: 'session-partner-1',
    tokens: authTokensFixture,
    user: authUserFixtures.partner,
  } as LoginResponse,
}
