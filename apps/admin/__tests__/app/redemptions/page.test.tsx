import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@/src/test-utils'
import RedemptionsPage from '@/app/(admin)/redemptions/page'
import { getAdminRedemptions } from '@/lib/api/redemptions'
import { redemptionFixtures, userFixtures } from '@/src/test-utils/fixtures'

// Mock the API
vi.mock('@/lib/api/redemptions', () => ({
  getAdminRedemptions: vi.fn(),
}))

// Mock the auth provider
vi.mock('@/components/providers/auth-provider', () => ({
  useAuth: () => ({
    user: userFixtures.admin,
    isLoading: false,
    error: null,
  }),
}))

// Mock the dialog components
vi.mock('@/components/redemptions/approve-dialog', () => ({
  ApproveDialog: () => <div data-testid="approve-dialog">Approve Dialog</div>,
}))

vi.mock('@/components/redemptions/reject-dialog', () => ({
  RejectDialog: () => <div data-testid="reject-dialog">Reject Dialog</div>,
}))

vi.mock('@/components/redemptions/dispatch-dialog', () => ({
  DispatchDialog: () => <div data-testid="dispatch-dialog">Dispatch Dialog</div>,
}))

vi.mock('@/components/redemptions/detail-modal', () => ({
  DetailModal: () => <div data-testid="detail-modal">Detail Modal</div>,
}))

// Mock sonner
vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}))

describe('RedemptionsPage - Smoke Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders table with redemption data', async () => {
    const mockData = {
      data: [
        redemptionFixtures.requested,
        redemptionFixtures.approved,
        redemptionFixtures.dispatched,
      ],
      meta: {
        total: 3,
        page: 1,
        pageSize: 20,
        totalPages: 1,
      },
    }

    vi.mocked(getAdminRedemptions).mockResolvedValue(mockData)

    render(<RedemptionsPage />)

    await waitFor(() => {
      // Check for multiple instances of the user
      const userElements = screen.getAllByText('Member User')
      expect(userElements.length).toBeGreaterThan(0)

      // Check for reward name
      const rewardElements = screen.getAllByText('Active Reward')
      expect(rewardElements.length).toBeGreaterThan(0)
    })
  })

  it('displays correct table columns (user, reward, status, date)', async () => {
    const mockData = {
      data: [redemptionFixtures.requested],
      meta: {
        total: 1,
        page: 1,
        pageSize: 20,
        totalPages: 1,
      },
    }

    vi.mocked(getAdminRedemptions).mockResolvedValue(mockData)

    render(<RedemptionsPage />)

    await waitFor(() => {
      // Column headers
      expect(screen.getByText('Usuário')).toBeInTheDocument()
      expect(screen.getByText('Recompensa')).toBeInTheDocument()
      expect(screen.getByText('Status')).toBeInTheDocument()
      expect(screen.getByText('Data')).toBeInTheDocument()

      // Data values
      expect(screen.getByText('Member User')).toBeInTheDocument()
      expect(screen.getByText('Active Reward')).toBeInTheDocument()
      expect(screen.getByText('REQUESTED')).toBeInTheDocument()
    })
  })

  it('displays status filter dropdown', async () => {
    const mockData = {
      data: [],
      meta: {
        total: 0,
        page: 1,
        pageSize: 20,
        totalPages: 0,
      },
    }

    vi.mocked(getAdminRedemptions).mockResolvedValue(mockData)

    render(<RedemptionsPage />)

    await waitFor(() => {
      // The select trigger should be present with placeholder or default value
      const selectTrigger = screen.getByRole('combobox')
      expect(selectTrigger).toBeInTheDocument()
    })
  })
})
