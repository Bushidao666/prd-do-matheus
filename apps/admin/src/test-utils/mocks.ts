import { vi } from 'vitest'
import type { User, Partner, Reward, Redemption } from '@/lib/api/types'

// Mock API client
export const mockApiClient = {
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
}

// Mock user data
export const mockUser: User = {
  id: '1',
  name: 'Test User',
  cpf: '123.456.789-00',
  email: 'test@example.com',
  phone: '(11) 99999-9999',
  address: 'Test Address, 123',
  role: 'ADMIN',
  status: 'ACTIVE',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}

export const mockMemberUser: User = {
  ...mockUser,
  id: '2',
  name: 'Member User',
  email: 'member@example.com',
  role: 'MEMBER',
}

// Mock partner data
export const mockPartner: Partner = {
  id: '1',
  name: 'Test Partner',
  tradeName: 'Test Partner Trade Name',
  description: 'Test partner description',
  responsibleName: 'Responsible Person',
  email: 'partner@example.com',
  phone: '(11) 88888-8888',
  whatsapp: '(11) 88888-8888',
  address: 'Partner Address, 456',
  logoUrl: 'https://example.com/logo.png',
  status: 'ACTIVE',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}

// Mock reward data
export const mockReward: Reward = {
  id: '1',
  partnerId: '1',
  name: 'Test Reward',
  description: 'Test reward description',
  imageUrl: 'https://example.com/reward.png',
  category: 'Test Category',
  pointsCost: 100,
  stock: 50,
  status: 'ACTIVE',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}

// Mock redemption data
export const mockRedemption: Redemption = {
  id: '1',
  userId: '2',
  rewardId: '1',
  partnerId: '1',
  quantity: 1,
  totalPoints: 100,
  status: 'REQUESTED',
  requestedAt: new Date().toISOString(),
  approvedAt: null,
  dispatchedAt: null,
  cancellationReason: null,
  notes: null,
  user: {
    id: '2',
    name: 'Member User',
    email: 'member@example.com',
  },
  reward: {
    id: '1',
    name: 'Test Reward',
    pointsCost: 100,
    partnerId: '1',
  },
  partner: {
    id: '1',
    name: 'Test Partner',
    whatsapp: '(11) 88888-8888',
    email: 'partner@example.com',
  },
}

// Mock authentication context
export const mockAuthContext = {
  user: mockUser,
  isLoading: false,
  error: null,
  login: vi.fn(),
  logout: vi.fn(),
  refetch: vi.fn(),
}

// Mock query hooks
export const mockUseQuery = (data: any, isLoading = false, error: any = null) => ({
  data,
  isLoading,
  error,
  refetch: vi.fn(),
  isError: !!error,
  isSuccess: !isLoading && !error,
})

export const mockUseMutation = () => ({
  mutate: vi.fn(),
  mutateAsync: vi.fn(),
  isLoading: false,
  isError: false,
  isSuccess: false,
  error: null,
  data: null,
  reset: vi.fn(),
})
