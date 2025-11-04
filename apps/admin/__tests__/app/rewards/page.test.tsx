import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@/src/test-utils'
import RewardsPage from '@/app/(admin)/rewards/page'
import { fetchRewards } from '@/lib/api/rewards'
import { fetchPartners } from '@/lib/api/partners'
import { rewardFixtures, partnerFixtures, userFixtures } from '@/src/test-utils/fixtures'

// Mock the API
vi.mock('@/lib/api/rewards', () => ({
  fetchRewards: vi.fn(),
}))

vi.mock('@/lib/api/partners', () => ({
  fetchPartners: vi.fn(),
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
vi.mock('@/components/rewards/reward-create-dialog', () => ({
  RewardCreateDialog: () => <div data-testid="reward-create-dialog">Create Dialog</div>,
}))

vi.mock('@/components/rewards/reward-edit-dialog', () => ({
  RewardEditDialog: () => <div data-testid="reward-edit-dialog">Edit Dialog</div>,
}))

vi.mock('@/components/rewards/reward-delete-dialog', () => ({
  RewardDeleteDialog: () => <div data-testid="reward-delete-dialog">Delete Dialog</div>,
}))

// Mock sonner
vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}))

describe('RewardsPage - Smoke Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders table with reward data', async () => {
    const mockRewardsData = {
      data: [rewardFixtures.active, rewardFixtures.expensive],
      meta: {
        total: 2,
        page: 1,
        pageSize: 20,
        totalPages: 1,
      },
    }

    const mockPartnersData = {
      data: [partnerFixtures.active],
      meta: {
        total: 1,
        page: 1,
        pageSize: 20,
        totalPages: 1,
      },
    }

    vi.mocked(fetchRewards).mockResolvedValue(mockRewardsData)
    vi.mocked(fetchPartners).mockResolvedValue(mockPartnersData)

    render(<RewardsPage />)

    await waitFor(() => {
      expect(screen.getByText('Active Reward')).toBeInTheDocument()
      expect(screen.getByText('Expensive Reward')).toBeInTheDocument()
    })
  })

  it('displays reward information (title, points, stock)', async () => {
    const mockRewardsData = {
      data: [rewardFixtures.active],
      meta: {
        total: 1,
        page: 1,
        pageSize: 20,
        totalPages: 1,
      },
    }

    const mockPartnersData = {
      data: [partnerFixtures.active],
      meta: {
        total: 1,
        page: 1,
        pageSize: 20,
        totalPages: 1,
      },
    }

    vi.mocked(fetchRewards).mockResolvedValue(mockRewardsData)
    vi.mocked(fetchPartners).mockResolvedValue(mockPartnersData)

    render(<RewardsPage />)

    await waitFor(() => {
      // Title
      expect(screen.getByText('Active Reward')).toBeInTheDocument()

      // Points cost (formatted as locale string)
      expect(screen.getByText('100')).toBeInTheDocument()

      // Stock
      expect(screen.getByText('50')).toBeInTheDocument()
    })
  })

  it('displays "Create Reward" button', async () => {
    const mockRewardsData = {
      data: [],
      meta: {
        total: 0,
        page: 1,
        pageSize: 20,
        totalPages: 0,
      },
    }

    const mockPartnersData = {
      data: [],
      meta: {
        total: 0,
        page: 1,
        pageSize: 20,
        totalPages: 0,
      },
    }

    vi.mocked(fetchRewards).mockResolvedValue(mockRewardsData)
    vi.mocked(fetchPartners).mockResolvedValue(mockPartnersData)

    render(<RewardsPage />)

    await waitFor(() => {
      const createButton = screen.getByRole('button', { name: /nova recompensa/i })
      expect(createButton).toBeInTheDocument()
    })
  })
})
