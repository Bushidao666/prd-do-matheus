// Mock API client
export const mockApiClient = {
  get: jest.fn(),
  post: jest.fn(),
  put: jest.fn(),
  patch: jest.fn(),
  delete: jest.fn(),
};

// Mock user data
export const mockUser = {
  id: 'user-1',
  email: 'test@example.com',
  name: 'Test User',
  cpf: '123.456.789-00',
  phone: '(11) 98765-4321',
  address: 'Rua Teste, 123',
  role: 'MEMBER' as const,
  status: 'ACTIVE' as const,
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
};

// Mock partner data
export const mockPartner = {
  id: 'partner-1',
  name: 'Parceiro Teste',
  tradeName: 'Parceiro Comércio',
  description: 'Uma descrição do parceiro',
  responsibleName: 'João Silva',
  email: 'parceiro@example.com',
  phone: '(11) 3456-7890',
  whatsapp: '5511987654321',
  address: 'Av. Parceiro, 456',
  logoUrl: 'https://example.com/logo.jpg',
  status: 'ACTIVE' as const,
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
};

// Mock reward data
export const mockReward = {
  id: 'reward-1',
  partnerId: 'partner-1',
  name: 'Recompensa Teste',
  description: 'Uma descrição da recompensa',
  imageUrl: 'https://example.com/reward.jpg',
  category: 'ELECTRONICS',
  pointsCost: 500,
  stock: 10,
  status: 'ACTIVE' as const,
  partner: mockPartner,
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
};

// Mock redemption data
export const mockRedemption = {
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
  user: mockUser,
  reward: mockReward,
  partner: mockPartner,
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
};

// Mock ledger entry
export const mockLedgerEntry = {
  id: 'ledger-1',
  userId: 'user-1',
  type: 'EARN' as const,
  points: 100,
  description: 'Pontos ganhos por reciclagem',
  metadata: { source: 'recycling' },
  createdById: null,
  redemptionId: null,
  importBatchId: null,
  createdAt: '2025-01-01T00:00:00Z',
};

// Mock navigation
export const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  dispatch: jest.fn(),
  setOptions: jest.fn(),
  addListener: jest.fn(),
  removeListener: jest.fn(),
  canGoBack: jest.fn(() => true),
  isFocused: jest.fn(() => true),
};

// Mock router
export const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  canGoBack: jest.fn(() => true),
};

// Mock route
export const mockRoute = {
  params: {},
  key: 'test-route',
  name: 'TestScreen',
};

// Mock auth context
export const mockAuthContext = {
  user: mockUser,
  token: 'mock-token',
  login: jest.fn(),
  logout: jest.fn(),
  register: jest.fn(),
  loading: false,
  isAuthenticated: true,
};

// Mock balance data
export const mockBalance = {
  balance: 1000,
  lifetimeEarned: 5000,
  lifetimeRedeemed: 4000,
};
