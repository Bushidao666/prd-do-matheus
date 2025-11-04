import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@/src/test-utils'
import DashboardPage from '@/app/(dashboard)/dashboard/page'
import { mockUser } from '@/src/test-utils/mocks'

// Mock the auth provider
vi.mock('@/components/providers/auth-provider', () => ({
  useAuth: vi.fn(() => ({
    user: mockUser,
    isLoading: false,
  })),
}))

// Mock the API functions
vi.mock('@/lib/api/users', () => ({
  fetchUserBalance: vi.fn(),
  fetchUserLedger: vi.fn(),
}))

// Import mocked functions
import { useAuth } from '@/components/providers/auth-provider'
import { fetchUserBalance, fetchUserLedger } from '@/lib/api/users'

describe('DashboardPage - Smoke Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    // Setup default mock implementations
    const mockUseAuth = useAuth as any
    mockUseAuth.mockReturnValue({
      user: mockUser,
      isLoading: false,
    })

    const mockFetchUserBalance = fetchUserBalance as any
    mockFetchUserBalance.mockResolvedValue({
      balance: 1500,
    })

    const mockFetchUserLedger = fetchUserLedger as any
    mockFetchUserLedger.mockResolvedValue({
      entries: [
        {
          id: '1',
          userId: mockUser.id,
          type: 'EARN',
          points: 100,
          description: 'Test earn',
          createdAt: new Date().toISOString(),
        },
        {
          id: '2',
          userId: mockUser.id,
          type: 'REDEEM',
          points: -50,
          description: 'Test redeem',
          createdAt: new Date().toISOString(),
        },
      ],
    })
  })

  it('renders without crashing', () => {
    render(<DashboardPage />)
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
  })

  it('shows metrics cards (balance, earnings, redemptions)', async () => {
    render(<DashboardPage />)

    await waitFor(() => {
      // Check for balance card
      expect(screen.getByText('Saldo Disponível')).toBeInTheDocument()

      // Check for earnings card
      expect(screen.getByText('Ganhos Recentes')).toBeInTheDocument()

      // Check for redemptions card
      expect(screen.getByText('Resgates Recentes')).toBeInTheDocument()
    })
  })

  it('shows recent transactions section', async () => {
    render(<DashboardPage />)

    await waitFor(() => {
      expect(screen.getByText('Transações Recentes')).toBeInTheDocument()
    })
  })

  it('handles loading state correctly', () => {
    const mockUseAuth = useAuth as any
    mockUseAuth.mockReturnValue({
      user: null,
      isLoading: true,
    })

    render(<DashboardPage />)

    // During loading, the page should still render the title
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
  })
})
