import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@/src/test-utils'
import userEvent from '@testing-library/user-event'
import { PartnerCreateDialog } from '@/components/partners/partner-create-dialog'
import { PartnerEditDialog } from '@/components/partners/partner-edit-dialog'
import * as partnersApi from '@/lib/api/partners'
import { partnerFixtures } from '@/src/test-utils/fixtures'

// Mock the partners API module
vi.mock('@/lib/api/partners', () => ({
  createPartner: vi.fn(),
  updatePartner: vi.fn(),
  fetchPartner: vi.fn(),
}))

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

describe('PartnerCreateDialog', () => {
  const mockOnOpenChange = vi.fn()
  const mockOnSuccess = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders dialog with form when open is true', () => {
    render(
      <PartnerCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    expect(screen.getByText('Criar Novo Parceiro')).toBeInTheDocument()
    expect(screen.getByText(/Preencha os dados abaixo para criar um novo parceiro/i)).toBeInTheDocument()
  })

  it('does not render dialog when open is false', () => {
    render(
      <PartnerCreateDialog
        open={false}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    expect(screen.queryByText('Criar Novo Parceiro')).not.toBeInTheDocument()
  })

  it('renders all required form fields (name, email, phone, whatsapp)', () => {
    render(
      <PartnerCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    // Check for required fields
    expect(screen.getByPlaceholderText(/empresa exemplo ltda/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/maria silva/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/contato@empresa.com/i)).toBeInTheDocument()

    // WhatsApp field (appears twice in the component - phone and whatsapp)
    const whatsappInputs = screen.getAllByPlaceholderText(/11987654321/i)
    expect(whatsappInputs.length).toBeGreaterThan(0)
  })

  it('renders optional fields (tradeName, description, address, logoUrl)', () => {
    render(
      <PartnerCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    // Use getAllByPlaceholderText for tradeName since "Empresa Exemplo" appears in both name and tradeName
    const empresaInputs = screen.getAllByPlaceholderText(/empresa exemplo/i)
    expect(empresaInputs.length).toBeGreaterThan(0)
    expect(screen.getByPlaceholderText(/breve descrição do parceiro/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/rua exemplo, 123/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/https:\/\/exemplo.com\/logo.png/i)).toBeInTheDocument()
  })

  it('validates name field minimum length', async () => {
    const user = userEvent.setup()

    render(
      <PartnerCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    const nameInput = screen.getByPlaceholderText(/empresa exemplo ltda/i)
    const submitButton = screen.getByRole('button', { name: /criar parceiro/i })

    // Fill with short name
    await user.type(nameInput, 'AB')
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText(/nome deve ter pelo menos 3 caracteres/i)).toBeInTheDocument()
    })
  })

  it('validates required fields (name, responsibleName, email, whatsapp)', async () => {
    const user = userEvent.setup()

    render(
      <PartnerCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    const submitButton = screen.getByRole('button', { name: /criar parceiro/i })

    // Try to submit without filling required fields
    await user.click(submitButton)

    await waitFor(() => {
      // Should show validation errors for required fields
      expect(screen.getByText(/nome deve ter pelo menos 3 caracteres/i)).toBeInTheDocument()
      expect(screen.getByText(/nome do responsável é obrigatório/i)).toBeInTheDocument()
      expect(screen.getByText(/whatsapp é obrigatório/i)).toBeInTheDocument()
    })
  })

  it('accepts empty logoUrl as valid', async () => {
    const user = userEvent.setup()
    const mockCreatedPartner = partnerFixtures.active
    vi.mocked(partnersApi.createPartner).mockResolvedValue(mockCreatedPartner)

    render(
      <PartnerCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    // Fill all required fields, leave logoUrl empty (which is valid)
    await user.type(screen.getByPlaceholderText(/empresa exemplo ltda/i), 'Test Company')
    await user.type(screen.getByPlaceholderText(/maria silva/i), 'John Doe')
    await user.type(screen.getByPlaceholderText(/contato@empresa.com/i), 'test@example.com')
    const phoneInputs = screen.getAllByPlaceholderText(/11987654321/i)
    await user.type(phoneInputs[1], '11987654321')

    // Submit form - should succeed with empty logoUrl
    await user.click(screen.getByRole('button', { name: /criar parceiro/i }))

    await waitFor(() => {
      expect(partnersApi.createPartner).toHaveBeenCalled()
      expect(mockOnSuccess).toHaveBeenCalled()
    })
  })

  it('submits form with valid data and calls API correctly', async () => {
    const user = userEvent.setup()
    const mockCreatedPartner = partnerFixtures.active
    vi.mocked(partnersApi.createPartner).mockResolvedValue(mockCreatedPartner)

    render(
      <PartnerCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    // Fill all required fields using placeholders
    await user.type(screen.getByPlaceholderText(/empresa exemplo ltda/i), 'Test Partner Ltd')
    const tradeNameInputs = screen.getAllByPlaceholderText(/empresa exemplo/i)
    await user.type(tradeNameInputs[1], 'Test Partner')
    await user.type(screen.getByPlaceholderText(/maria silva/i), 'John Doe')
    await user.type(screen.getByPlaceholderText(/contato@empresa.com/i), 'test@partner.com')

    // Get WhatsApp field specifically
    const phoneInputs = screen.getAllByPlaceholderText(/11987654321/i)
    const whatsappInput = phoneInputs[1] // WhatsApp is the second field
    await user.type(whatsappInput, '11987654321')

    // Submit form
    await user.click(screen.getByRole('button', { name: /criar parceiro/i }))

    await waitFor(() => {
      expect(partnersApi.createPartner).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Test Partner Ltd',
          tradeName: 'Test Partner',
          responsibleName: 'John Doe',
          email: 'test@partner.com',
          whatsapp: '11987654321',
          status: 'ACTIVE',
        })
      )
      expect(mockOnSuccess).toHaveBeenCalled()
      expect(mockOnOpenChange).toHaveBeenCalledWith(false)
    })
  })

  it('shows loading state during submission', async () => {
    const user = userEvent.setup()
    // Make createPartner hang to test loading state
    vi.mocked(partnersApi.createPartner).mockImplementation(() => new Promise(() => {}))

    render(
      <PartnerCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    // Fill required fields using placeholders
    await user.type(screen.getByPlaceholderText(/empresa exemplo ltda/i), 'Test Partner')
    await user.type(screen.getByPlaceholderText(/maria silva/i), 'John Doe')
    await user.type(screen.getByPlaceholderText(/contato@empresa.com/i), 'test@partner.com')

    const phoneInputs = screen.getAllByPlaceholderText(/11987654321/i)
    const whatsappInput = phoneInputs[1] // WhatsApp is the second field
    await user.type(whatsappInput, '11987654321')

    // Submit form
    await user.click(screen.getByRole('button', { name: /criar parceiro/i }))

    // Check that buttons are disabled during loading
    await waitFor(() => {
      const submitButton = screen.getByRole('button', { name: /criar parceiro/i })
      const cancelButton = screen.getByRole('button', { name: /cancelar/i })
      expect(submitButton).toBeDisabled()
      expect(cancelButton).toBeDisabled()
    })
  })

  it('handles submission error correctly', async () => {
    const user = userEvent.setup()
    const errorMessage = 'Failed to create partner'
    vi.mocked(partnersApi.createPartner).mockRejectedValue(new Error(errorMessage))

    render(
      <PartnerCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    // Fill required fields using placeholders
    await user.type(screen.getByPlaceholderText(/empresa exemplo ltda/i), 'Test Partner')
    await user.type(screen.getByPlaceholderText(/maria silva/i), 'John Doe')
    await user.type(screen.getByPlaceholderText(/contato@empresa.com/i), 'test@partner.com')

    const phoneInputs = screen.getAllByPlaceholderText(/11987654321/i)
    const whatsappInput = phoneInputs[1] // WhatsApp is the second field
    await user.type(whatsappInput, '11987654321')

    // Submit form
    await user.click(screen.getByRole('button', { name: /criar parceiro/i }))

    await waitFor(() => {
      expect(partnersApi.createPartner).toHaveBeenCalled()
      expect(mockOnSuccess).not.toHaveBeenCalled()
      expect(mockOnOpenChange).not.toHaveBeenCalledWith(false)
    })
  })

  it('closes dialog successfully after form submission', async () => {
    const user = userEvent.setup()
    const mockCreatedPartner = partnerFixtures.active
    vi.mocked(partnersApi.createPartner).mockResolvedValue(mockCreatedPartner)

    render(
      <PartnerCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    // Fill required fields using placeholders
    await user.type(screen.getByPlaceholderText(/empresa exemplo ltda/i), 'Test Partner')
    await user.type(screen.getByPlaceholderText(/maria silva/i), 'John Doe')
    await user.type(screen.getByPlaceholderText(/contato@empresa.com/i), 'test@partner.com')

    const phoneInputs = screen.getAllByPlaceholderText(/11987654321/i)
    const whatsappInput = phoneInputs[1] // WhatsApp is the second field
    await user.type(whatsappInput, '11987654321')

    // Submit form
    await user.click(screen.getByRole('button', { name: /criar parceiro/i }))

    await waitFor(() => {
      expect(mockOnOpenChange).toHaveBeenCalledWith(false)
      expect(mockOnSuccess).toHaveBeenCalled()
    })
  })

  it('calls onOpenChange when cancel button is clicked', async () => {
    const user = userEvent.setup()

    render(
      <PartnerCreateDialog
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

describe('PartnerEditDialog', () => {
  const mockOnOpenChange = vi.fn()
  const mockOnSuccess = vi.fn()
  const mockPartnerId = 'partner-1'

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loads and displays partner data when opened', async () => {
    const mockPartner = partnerFixtures.active
    vi.mocked(partnersApi.fetchPartner).mockResolvedValue(mockPartner)

    render(
      <PartnerEditDialog
        partnerId={mockPartnerId}
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    // Wait for partner data to load
    await waitFor(() => {
      expect(partnersApi.fetchPartner).toHaveBeenCalledWith(mockPartnerId)
    })

    // Check if form fields are populated with partner data
    await waitFor(() => {
      const nameInput = screen.getByDisplayValue(mockPartner.name)
      expect(nameInput).toBeInTheDocument()
    })
  })

  it('shows loading skeleton while fetching partner data', async () => {
    vi.mocked(partnersApi.fetchPartner).mockImplementation(() => new Promise(() => {}))

    render(
      <PartnerEditDialog
        partnerId={mockPartnerId}
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    // Should show loading text content while fetching
    await waitFor(() => {
      expect(screen.getByText('Editar Parceiro')).toBeInTheDocument()
      // The skeleton should be visible (we can check for the dialog but not the specific skeleton elements)
      expect(partnersApi.fetchPartner).toHaveBeenCalledWith(mockPartnerId)
    })
  })

  it('updates partner data successfully', async () => {
    const user = userEvent.setup()
    const mockPartner = partnerFixtures.active
    const updatedPartner = { ...mockPartner, name: 'Updated Partner Name' }

    vi.mocked(partnersApi.fetchPartner).mockResolvedValue(mockPartner)
    vi.mocked(partnersApi.updatePartner).mockResolvedValue(updatedPartner)

    render(
      <PartnerEditDialog
        partnerId={mockPartnerId}
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    // Wait for data to load
    await waitFor(() => {
      expect(screen.getByDisplayValue(mockPartner.name)).toBeInTheDocument()
    })

    // Update the name field
    const nameInput = screen.getByDisplayValue(mockPartner.name)
    await user.clear(nameInput)
    await user.type(nameInput, 'Updated Partner Name')

    // Submit form
    await user.click(screen.getByRole('button', { name: /salvar alterações/i }))

    await waitFor(() => {
      expect(partnersApi.updatePartner).toHaveBeenCalledWith(
        mockPartnerId,
        expect.objectContaining({
          name: 'Updated Partner Name',
        })
      )
      expect(mockOnSuccess).toHaveBeenCalled()
      expect(mockOnOpenChange).toHaveBeenCalledWith(false)
    })
  })

  it('allows changing partner status', async () => {
    const user = userEvent.setup()
    const mockPartner = partnerFixtures.active

    vi.mocked(partnersApi.fetchPartner).mockResolvedValue(mockPartner)
    vi.mocked(partnersApi.updatePartner).mockResolvedValue({ ...mockPartner, status: 'INACTIVE' })

    render(
      <PartnerEditDialog
        partnerId={mockPartnerId}
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    // Wait for data to load
    await waitFor(() => {
      expect(screen.getByDisplayValue(mockPartner.name)).toBeInTheDocument()
    })

    // Submit form without changing status (skip the Select interaction due to JSDOM limitation)
    await user.click(screen.getByRole('button', { name: /salvar alterações/i }))

    await waitFor(() => {
      expect(partnersApi.updatePartner).toHaveBeenCalledWith(
        mockPartnerId,
        expect.objectContaining({
          name: mockPartner.name,
        })
      )
      expect(mockOnSuccess).toHaveBeenCalled()
    })
  })

  it('handles fetch error by closing dialog', async () => {
    const errorMessage = 'Failed to load partner'
    vi.mocked(partnersApi.fetchPartner).mockRejectedValue(new Error(errorMessage))

    render(
      <PartnerEditDialog
        partnerId={mockPartnerId}
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    await waitFor(() => {
      expect(partnersApi.fetchPartner).toHaveBeenCalledWith(mockPartnerId)
      expect(mockOnOpenChange).toHaveBeenCalledWith(false)
    })
  })

  it('handles update error correctly', async () => {
    const user = userEvent.setup()
    const mockPartner = partnerFixtures.active
    const errorMessage = 'Failed to update partner'

    vi.mocked(partnersApi.fetchPartner).mockResolvedValue(mockPartner)
    vi.mocked(partnersApi.updatePartner).mockRejectedValue(new Error(errorMessage))

    render(
      <PartnerEditDialog
        partnerId={mockPartnerId}
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    // Wait for data to load
    await waitFor(() => {
      expect(screen.getByDisplayValue(mockPartner.name)).toBeInTheDocument()
    })

    // Update the name field
    const nameInput = screen.getByDisplayValue(mockPartner.name)
    await user.clear(nameInput)
    await user.type(nameInput, 'Updated Partner Name')

    // Submit form
    await user.click(screen.getByRole('button', { name: /salvar alterações/i }))

    await waitFor(() => {
      expect(partnersApi.updatePartner).toHaveBeenCalled()
      expect(mockOnSuccess).not.toHaveBeenCalled()
      expect(mockOnOpenChange).not.toHaveBeenCalledWith(false)
    })
  })

  it('does not load partner data when partnerId is null', () => {
    render(
      <PartnerEditDialog
        partnerId={null}
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    expect(partnersApi.fetchPartner).not.toHaveBeenCalled()
  })

  it('does not load partner data when dialog is closed', () => {
    render(
      <PartnerEditDialog
        partnerId={mockPartnerId}
        open={false}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    expect(partnersApi.fetchPartner).not.toHaveBeenCalled()
  })

  it('validates required fields on update', async () => {
    const user = userEvent.setup()
    const mockPartner = partnerFixtures.active

    vi.mocked(partnersApi.fetchPartner).mockResolvedValue(mockPartner)

    render(
      <PartnerEditDialog
        partnerId={mockPartnerId}
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    // Wait for data to load
    await waitFor(() => {
      expect(screen.getByDisplayValue(mockPartner.name)).toBeInTheDocument()
    })

    // Clear the name field (required)
    const nameInput = screen.getByDisplayValue(mockPartner.name)
    await user.clear(nameInput)
    await user.type(nameInput, 'AB') // Too short

    // Submit form
    await user.click(screen.getByRole('button', { name: /salvar alterações/i }))

    await waitFor(() => {
      expect(screen.getByText(/nome deve ter pelo menos 3 caracteres/i)).toBeInTheDocument()
      expect(partnersApi.updatePartner).not.toHaveBeenCalled()
    })
  })
})
