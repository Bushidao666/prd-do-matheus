import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@/src/test-utils'
import PartnersPage from '@/app/(admin)/partners/page'
import { fetchPartners } from '@/lib/api/partners'
import { partnerFixtures } from '@/src/test-utils/fixtures'
import { userFixtures } from '@/src/test-utils/fixtures'

// Mock the API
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
vi.mock('@/components/partners/partner-create-dialog', () => ({
  PartnerCreateDialog: () => <div data-testid="partner-create-dialog">Create Dialog</div>,
}))

vi.mock('@/components/partners/partner-edit-dialog', () => ({
  PartnerEditDialog: () => <div data-testid="partner-edit-dialog">Edit Dialog</div>,
}))

vi.mock('@/components/partners/partner-delete-dialog', () => ({
  PartnerDeleteDialog: () => <div data-testid="partner-delete-dialog">Delete Dialog</div>,
}))

// Mock sonner
vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}))

describe('PartnersPage - Smoke Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders table with partner data', async () => {
    const mockData = {
      data: [partnerFixtures.active, partnerFixtures.inactive],
      meta: {
        total: 2,
        page: 1,
        pageSize: 20,
        totalPages: 1,
      },
    }

    vi.mocked(fetchPartners).mockResolvedValue(mockData)

    render(<PartnersPage />)

    await waitFor(() => {
      expect(screen.getByText('Active Partner')).toBeInTheDocument()
      expect(screen.getByText('Inactive Partner')).toBeInTheDocument()
    })
  })

  it('displays correct table columns', async () => {
    const mockData = {
      data: [partnerFixtures.active],
      meta: {
        total: 1,
        page: 1,
        pageSize: 20,
        totalPages: 1,
      },
    }

    vi.mocked(fetchPartners).mockResolvedValue(mockData)

    render(<PartnersPage />)

    await waitFor(() => {
      expect(screen.getByText('Parceiro')).toBeInTheDocument()
      expect(screen.getByText('Responsável')).toBeInTheDocument()
      expect(screen.getByText('Contato')).toBeInTheDocument()
      expect(screen.getByText('Status')).toBeInTheDocument()
      expect(screen.getByText('Ações')).toBeInTheDocument()
    })
  })

  it('displays "Create Partner" button', async () => {
    const mockData = {
      data: [],
      meta: {
        total: 0,
        page: 1,
        pageSize: 20,
        totalPages: 0,
      },
    }

    vi.mocked(fetchPartners).mockResolvedValue(mockData)

    render(<PartnersPage />)

    await waitFor(() => {
      const createButton = screen.getByRole('button', { name: /novo parceiro/i })
      expect(createButton).toBeInTheDocument()
    })
  })
})
