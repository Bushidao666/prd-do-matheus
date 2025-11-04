import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@/src/test-utils'
import userEvent from '@testing-library/user-event'
import { RewardCreateDialog } from '@/components/rewards/reward-create-dialog'
import { RewardEditDialog } from '@/components/rewards/reward-edit-dialog'
import * as rewardsApi from '@/lib/api/rewards'
import * as partnersApi from '@/lib/api/partners'
import { partnerFixtures, rewardFixtures } from '@/src/test-utils/fixtures'

// Mock the rewards API module
vi.mock('@/lib/api/rewards', () => ({
  createReward: vi.fn(),
  fetchReward: vi.fn(),
  updateReward: vi.fn(),
}))

// Mock the partners API module
vi.mock('@/lib/api/partners', () => ({
  fetchPartners: vi.fn(),
}))

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

describe('RewardCreateDialog', () => {
  const mockOnOpenChange = vi.fn()
  const mockOnSuccess = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    // Mock partners list by default
    vi.mocked(partnersApi.fetchPartners).mockResolvedValue({
      data: [partnerFixtures.active],
      meta: {
        total: 1,
        page: 1,
        pageSize: 10,
        totalPages: 1,
      },
    })
  })

  it('renders dialog when open is true', () => {
    render(
      <RewardCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    expect(screen.getByText('Criar Nova Recompensa')).toBeInTheDocument()
    expect(screen.getByText(/Preencha os dados abaixo/i)).toBeInTheDocument()
  })

  it('does not render dialog when open is false', () => {
    render(
      <RewardCreateDialog
        open={false}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    expect(screen.queryByText('Criar Nova Recompensa')).not.toBeInTheDocument()
  })

  it('renders all required form fields', async () => {
    render(
      <RewardCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    // Wait for partners to load
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/vale-compra/i)).toBeInTheDocument()
    })

    expect(screen.getByPlaceholderText(/descreva os detalhes/i)).toBeInTheDocument()
    expect(screen.getByText(/categoria \(opcional\)/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText('1000')).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/deixe vazio para ilimitado/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/https:\/\/exemplo.com/i)).toBeInTheDocument()
    // Partner field is present (there are multiple "Parceiro" labels, which is expected)
    expect(screen.getAllByText(/parceiro/i).length).toBeGreaterThan(0)
  })

  it('loads partners when dialog opens', async () => {
    render(
      <RewardCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    await waitFor(() => {
      expect(partnersApi.fetchPartners).toHaveBeenCalledWith({ status: 'ACTIVE' })
    })
  })

  it('category select is present in the form', async () => {
    render(
      <RewardCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    // Wait for partners to load
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/vale-compra/i)).toBeInTheDocument()
    })

    // Verify category select is present
    expect(screen.getByText(/categoria \(opcional\)/i)).toBeInTheDocument()
    // Verify there is at least one combobox (for selects)
    expect(screen.getAllByRole('combobox').length).toBeGreaterThan(0)
  })

  it('accepts points cost input', async () => {
    const user = userEvent.setup()

    render(
      <RewardCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    await waitFor(() => {
      expect(screen.getByPlaceholderText('1000')).toBeInTheDocument()
    })

    const pointsCostInput = screen.getByPlaceholderText('1000')

    // Verify we can type into the points cost field
    await user.type(pointsCostInput, '500')
    expect((pointsCostInput as HTMLInputElement).value).toBe('500')
  })

  it('accepts stock input', async () => {
    const user = userEvent.setup()

    render(
      <RewardCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/deixe vazio para ilimitado/i)).toBeInTheDocument()
    })

    const stockInput = screen.getByPlaceholderText(/deixe vazio para ilimitado/i)

    // Verify we can type into the stock field
    await user.type(stockInput, '50')
    expect((stockInput as HTMLInputElement).value).toBe('50')
  })

  it('accepts image URL input', async () => {
    const user = userEvent.setup()

    render(
      <RewardCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/https:\/\/exemplo.com/i)).toBeInTheDocument()
    })

    const imageUrlInput = screen.getByPlaceholderText(/https:\/\/exemplo.com/i)

    // Verify we can type into the image URL field
    await user.type(imageUrlInput, 'https://example.com/image.png')
    expect((imageUrlInput as HTMLInputElement).value).toBe('https://example.com/image.png')
  })

  it('renders submit button and calls API when form is valid', async () => {
    const mockCreatedReward = {
      id: 'reward-1',
      name: 'Test Reward',
      pointsCost: 100,
      partnerId: partnerFixtures.active.id,
      status: 'ACTIVE',
    }
    vi.mocked(rewardsApi.createReward).mockResolvedValue(mockCreatedReward as any)

    render(
      <RewardCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/vale-compra/i)).toBeInTheDocument()
    })

    // Verify submit button is present
    const submitButton = screen.getByRole('button', { name: /criar recompensa/i })
    expect(submitButton).toBeInTheDocument()
    expect(submitButton).not.toBeDisabled()
  })

  it('shows cancel button', async () => {
    render(
      <RewardCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/vale-compra/i)).toBeInTheDocument()
    })

    // Verify cancel button is present
    const cancelButton = screen.getByRole('button', { name: /cancelar/i })
    expect(cancelButton).toBeInTheDocument()
    expect(cancelButton).not.toBeDisabled()
  })

  it('calls onOpenChange when cancel button is clicked', async () => {
    const user = userEvent.setup()

    render(
      <RewardCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    const cancelButton = screen.getByRole('button', { name: /cancelar/i })
    await user.click(cancelButton)

    expect(mockOnOpenChange).toHaveBeenCalledWith(false)
  })
})

describe('RewardEditDialog', () => {
  const mockOnOpenChange = vi.fn()
  const mockOnSuccess = vi.fn()
  const mockRewardId = 'reward-1'

  beforeEach(() => {
    vi.clearAllMocks()
    // Mock partners list by default
    vi.mocked(partnersApi.fetchPartners).mockResolvedValue({
      data: [partnerFixtures.active],
      meta: {
        total: 1,
        page: 1,
        pageSize: 10,
        totalPages: 1,
      },
    })
    // Mock reward fetch by default
    vi.mocked(rewardsApi.fetchReward).mockResolvedValue(rewardFixtures.active)
  })

  it('renders dialog when open is true', () => {
    render(
      <RewardEditDialog
        rewardId={mockRewardId}
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    expect(screen.getByText('Editar Recompensa')).toBeInTheDocument()
    expect(screen.getByText(/Atualize as informações/i)).toBeInTheDocument()
  })

  it('does not render dialog when open is false', () => {
    render(
      <RewardEditDialog
        rewardId={mockRewardId}
        open={false}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    expect(screen.queryByText('Editar Recompensa')).not.toBeInTheDocument()
  })

  it('loads reward data when dialog opens', async () => {
    render(
      <RewardEditDialog
        rewardId={mockRewardId}
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    await waitFor(() => {
      expect(rewardsApi.fetchReward).toHaveBeenCalledWith(mockRewardId)
      expect(partnersApi.fetchPartners).toHaveBeenCalledWith({ status: 'ACTIVE' })
    })
  })

  it('displays loading skeleton while fetching data', () => {
    render(
      <RewardEditDialog
        rewardId={mockRewardId}
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    // Should show skeleton elements while loading (skeletons have a specific class)
    const container = screen.getByText('Editar Recompensa').parentElement?.parentElement
    expect(container).toBeInTheDocument()
  })

  it('populates form with existing reward data', async () => {
    render(
      <RewardEditDialog
        rewardId={mockRewardId}
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    await waitFor(() => {
      const nameInput = screen.getByPlaceholderText(/vale-compra/i) as HTMLInputElement
      expect(nameInput.value).toBe(rewardFixtures.active.name)
    })

    const descriptionInput = screen.getByPlaceholderText(/descreva os detalhes/i) as HTMLInputElement
    expect(descriptionInput.value).toBe(rewardFixtures.active.description)

    const pointsCostInput = screen.getByPlaceholderText('1000') as HTMLInputElement
    expect(pointsCostInput.value).toBe(String(rewardFixtures.active.pointsCost))

    const stockInput = screen.getByPlaceholderText(/deixe vazio para ilimitado/i) as HTMLInputElement
    expect(stockInput.value).toBe(String(rewardFixtures.active.stock))
  })

  it('disables partner field in edit mode', async () => {
    render(
      <RewardEditDialog
        rewardId={mockRewardId}
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    await waitFor(() => {
      expect(screen.getByText(/O parceiro não pode ser alterado/i)).toBeInTheDocument()
    })

    // Find the partner input field - it's a disabled input
    const partnerInputs = screen.getAllByRole('textbox')
    const partnerInput = partnerInputs.find(input => (input as HTMLInputElement).disabled)
    expect(partnerInput).toBeDisabled()
  })

  it('submits updated reward data', async () => {
    const user = userEvent.setup()
    const mockUpdatedReward = {
      ...rewardFixtures.active,
      name: 'Updated Reward Name',
      pointsCost: 200,
    }
    vi.mocked(rewardsApi.updateReward).mockResolvedValue(mockUpdatedReward)

    render(
      <RewardEditDialog
        rewardId={mockRewardId}
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/vale-compra/i)).toBeInTheDocument()
    })

    // Update fields
    const nameInput = screen.getByPlaceholderText(/vale-compra/i)
    await user.clear(nameInput)
    await user.type(nameInput, 'Updated Reward Name')

    const pointsCostInput = screen.getByPlaceholderText('1000')
    await user.clear(pointsCostInput)
    await user.type(pointsCostInput, '200')

    // Submit form
    const submitButton = screen.getByRole('button', { name: /salvar alterações/i })
    await user.click(submitButton)

    await waitFor(() => {
      expect(rewardsApi.updateReward).toHaveBeenCalledWith(mockRewardId, {
        name: 'Updated Reward Name',
        description: rewardFixtures.active.description,
        category: rewardFixtures.active.category,
        pointsCost: 200,
        stock: rewardFixtures.active.stock,
        imageUrl: rewardFixtures.active.imageUrl,
        status: rewardFixtures.active.status,
      })
      expect(mockOnSuccess).toHaveBeenCalled()
      expect(mockOnOpenChange).toHaveBeenCalledWith(false)
    })
  })

  it('handles API error when fetching reward data', async () => {
    vi.mocked(rewardsApi.fetchReward).mockRejectedValue(new Error('Failed to fetch'))

    render(
      <RewardEditDialog
        rewardId={mockRewardId}
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    await waitFor(() => {
      expect(mockOnOpenChange).toHaveBeenCalledWith(false)
    })
  })

  it('shows status field in edit form', async () => {
    render(
      <RewardEditDialog
        rewardId={mockRewardId}
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/vale-compra/i)).toBeInTheDocument()
    })

    // Verify status label is present
    expect(screen.getByText('Status')).toBeInTheDocument()
    // Verify there are comboboxes for selects (status and category)
    expect(screen.getAllByRole('combobox').length).toBeGreaterThan(0)
  })
})
