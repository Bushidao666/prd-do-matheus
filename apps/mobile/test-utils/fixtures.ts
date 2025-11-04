// User fixtures
export const userFixture = {
  id: 'user-1',
  email: 'user@test.com',
  name: 'Test User',
  cpf: '123.456.789-00',
  phone: '(11) 98765-4321',
  address: 'Rua Teste, 123',
  role: 'MEMBER' as const,
  status: 'ACTIVE' as const,
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
};

export const adminUserFixture = {
  ...userFixture,
  id: 'admin-1',
  email: 'admin@test.com',
  name: 'Admin User',
  role: 'ADMIN' as const,
};

// Partner fixtures
export const partnerFixture = {
  id: 'partner-1',
  name: 'Eco Store',
  tradeName: 'Eco Store Ltda',
  description: 'Loja de produtos sustentáveis',
  responsibleName: 'Maria Silva',
  email: 'contato@ecostore.com',
  phone: '(11) 3456-7890',
  whatsapp: '5511987654321',
  address: 'Av. Sustentável, 456',
  logoUrl: 'https://example.com/eco-logo.jpg',
  status: 'ACTIVE' as const,
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
};

// Reward fixtures
export const rewardFixture = {
  id: 'reward-1',
  partnerId: 'partner-1',
  name: 'Garrafa Reutilizável',
  description: 'Garrafa de aço inoxidável 500ml',
  imageUrl: 'https://example.com/garrafa.jpg',
  category: 'HOUSEHOLD',
  pointsCost: 500,
  stock: 10,
  status: 'ACTIVE' as const,
  partner: partnerFixture,
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
};

export const expensiveRewardFixture = {
  ...rewardFixture,
  id: 'reward-2',
  name: 'Bicicleta Elétrica',
  description: 'Bicicleta elétrica dobrável',
  pointsCost: 50000,
  stock: 2,
};

export const outOfStockRewardFixture = {
  ...rewardFixture,
  id: 'reward-3',
  name: 'Kit Solar',
  description: 'Kit de energia solar portátil',
  pointsCost: 15000,
  stock: 0,
  status: 'OUT_OF_STOCK' as const,
};

// Redemption fixtures
export const redemptionFixture = {
  id: 'redemption-1',
  userId: 'user-1',
  rewardId: 'reward-1',
  partnerId: 'partner-1',
  quantity: 1,
  totalPoints: 500,
  status: 'REQUESTED' as const,
  requestedAt: '2025-01-01T00:00:00Z',
  approvedAt: null,
  dispatchedAt: null,
  cancelledAt: null,
  cancellationReason: null,
  dispatchChannel: null,
  notes: null,
  user: userFixture,
  reward: rewardFixture,
  partner: partnerFixture,
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
};

export const approvedRedemptionFixture = {
  ...redemptionFixture,
  id: 'redemption-2',
  status: 'APPROVED' as const,
  approvedAt: '2025-01-02T00:00:00Z',
};

export const dispatchedRedemptionFixture = {
  ...approvedRedemptionFixture,
  id: 'redemption-3',
  status: 'DISPATCHED' as const,
  dispatchedAt: '2025-01-03T00:00:00Z',
  dispatchChannel: 'WHATSAPP' as const,
};

// Ledger entry fixtures
export const earnLedgerEntryFixture = {
  id: 'ledger-1',
  userId: 'user-1',
  type: 'EARN' as const,
  points: 100,
  description: 'Pontos ganhos por reciclagem',
  metadata: { source: 'recycling', weight: 5 },
  createdById: null,
  redemptionId: null,
  importBatchId: null,
  createdAt: '2025-01-01T00:00:00Z',
};

export const redeemLedgerEntryFixture = {
  id: 'ledger-2',
  userId: 'user-1',
  type: 'REDEEM' as const,
  points: -500,
  description: 'Resgate de Garrafa Reutilizável',
  metadata: null,
  createdById: null,
  redemptionId: 'redemption-1',
  importBatchId: null,
  createdAt: '2025-01-02T00:00:00Z',
};

export const adjustmentLedgerEntryFixture = {
  id: 'ledger-3',
  userId: 'user-1',
  type: 'ADJUSTMENT' as const,
  points: 50,
  description: 'Ajuste manual de pontos',
  metadata: { reason: 'correction' },
  createdById: 'admin-1',
  redemptionId: null,
  importBatchId: null,
  createdAt: '2025-01-03T00:00:00Z',
};

// Balance fixture
export const balanceFixture = {
  balance: 1000,
  lifetimeEarned: 5000,
  lifetimeRedeemed: 4000,
};

// Login credentials fixture
export const loginCredentialsFixture = {
  email: 'user@test.com',
  password: 'Test@123',
};

// Registration data fixture
export const registrationDataFixture = {
  name: 'New User',
  email: 'newuser@test.com',
  cpf: '987.654.321-00',
  phone: '(11) 91234-5678',
  address: 'Rua Nova, 789',
  password: 'Test@123',
  confirmPassword: 'Test@123',
};

// Auth response fixture
export const authResponseFixture = {
  sessionId: 'session-123',
  tokens: {
    accessToken: 'access-token-123',
    refreshToken: 'refresh-token-123',
    tokenType: 'Bearer' as const,
    expiresIn: 3600,
    refreshTokenExpiresIn: 86400,
  },
  user: userFixture,
};

// Rewards list fixture
export const rewardsListFixture = {
  data: [rewardFixture, expensiveRewardFixture, outOfStockRewardFixture],
  meta: {
    total: 3,
    page: 1,
    pageSize: 10,
    totalPages: 1,
  },
};

// Redemptions list fixture
export const redemptionsListFixture = {
  data: [redemptionFixture, approvedRedemptionFixture, dispatchedRedemptionFixture],
  meta: {
    total: 3,
    page: 1,
    pageSize: 10,
    pageCount: 1,
  },
};

// Ledger entries list fixture
export const ledgerEntriesFixture = {
  entries: [earnLedgerEntryFixture, redeemLedgerEntryFixture, adjustmentLedgerEntryFixture],
  nextCursor: null,
};
