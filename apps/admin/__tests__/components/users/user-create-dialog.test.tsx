import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@/src/test-utils'
import userEvent from '@testing-library/user-event'
import { UserCreateDialog } from '@/components/users/user-create-dialog'
import * as usersApi from '@/lib/api/users'

// Mock the users API module
vi.mock('@/lib/api/users', () => ({
  createUser: vi.fn(),
}))

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

describe('UserCreateDialog', () => {
  const mockOnOpenChange = vi.fn()
  const mockOnSuccess = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders dialog when open is true', () => {
    render(
      <UserCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    expect(screen.getByText('Criar Novo Usuário')).toBeInTheDocument()
    expect(screen.getByText(/Preencha os dados abaixo/i)).toBeInTheDocument()
  })

  it('does not render dialog when open is false', () => {
    render(
      <UserCreateDialog
        open={false}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    expect(screen.queryByText('Criar Novo Usuário')).not.toBeInTheDocument()
  })

  it('renders all required form fields', () => {
    render(
      <UserCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    expect(screen.getByPlaceholderText(/joão da silva/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/12345678901/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/joao@exemplo.com/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/11987654321/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/••••••/i)).toBeInTheDocument()
    expect(screen.getByText(/selecione a função/i)).toBeInTheDocument()
  })

  it('validates CPF format (11 digits only)', async () => {
    const user = userEvent.setup()

    render(
      <UserCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    const cpfInput = screen.getByPlaceholderText(/12345678901/i)
    const submitButton = screen.getByRole('button', { name: /criar usuário/i })

    // Fill only CPF with invalid format
    await user.type(cpfInput, '123')
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText(/CPF deve ter 11 dígitos/i)).toBeInTheDocument()
    })
  })

  it('validates email format', async () => {
    const user = userEvent.setup()

    render(
      <UserCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    const emailInput = screen.getByPlaceholderText(/joao@exemplo.com/i)
    const submitButton = screen.getByRole('button', { name: /criar usuário/i })

    // Fill with invalid email
    await user.type(emailInput, 'invalid-email')
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText(/email inválido/i)).toBeInTheDocument()
    })
  })

  it('validates password minimum length', async () => {
    const user = userEvent.setup()

    render(
      <UserCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    const passwordInput = screen.getByPlaceholderText(/••••••/i)
    const submitButton = screen.getByRole('button', { name: /criar usuário/i })

    // Fill with short password
    await user.type(passwordInput, '12345')
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText(/Senha deve ter pelo menos 6 caracteres/i)).toBeInTheDocument()
    })
  })

  it('shows password strength indicator', async () => {
    const user = userEvent.setup()

    render(
      <UserCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    const passwordInput = screen.getByPlaceholderText(/••••••/i)

    // Weak password
    await user.type(passwordInput, '123456')
    expect(screen.getByText(/Força da senha: Fraca/i)).toBeInTheDocument()

    // Clear and type medium password
    await user.clear(passwordInput)
    await user.type(passwordInput, '12345678')
    expect(screen.getByText(/Força da senha: Média/i)).toBeInTheDocument()

    // Clear and type strong password
    await user.clear(passwordInput)
    await user.type(passwordInput, '1234567890ab')
    expect(screen.getByText(/Força da senha: Forte/i)).toBeInTheDocument()
  })

  it('submits form with valid data', async () => {
    const user = userEvent.setup()
    const mockCreatedUser = { id: '1', name: 'Test User' }
    vi.mocked(usersApi.createUser).mockResolvedValue(mockCreatedUser as any)

    render(
      <UserCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    // Fill all required fields
    await user.type(screen.getByLabelText(/nome completo/i), 'Test User')
    await user.type(screen.getByLabelText(/cpf/i), '12345678901')
    await user.type(screen.getByLabelText(/^email$/i), 'test@example.com')
    await user.type(screen.getByLabelText(/senha/i), 'password123')

    // Submit form
    await user.click(screen.getByRole('button', { name: /criar usuário/i }))

    await waitFor(() => {
      // Fixed: Changed passwordHash to password to match API contract
      expect(usersApi.createUser).toHaveBeenCalledWith({
        name: 'Test User',
        cpf: '12345678901',
        email: 'test@example.com',
        phone: undefined,
        password: 'password123',
        role: 'MEMBER',
      })
      expect(mockOnSuccess).toHaveBeenCalled()
      expect(mockOnOpenChange).toHaveBeenCalledWith(false)
    })
  })

  it('handles submission error', async () => {
    const user = userEvent.setup()
    const errorMessage = 'Failed to create user'
    vi.mocked(usersApi.createUser).mockRejectedValue(new Error(errorMessage))

    render(
      <UserCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    // Fill all required fields
    await user.type(screen.getByLabelText(/nome completo/i), 'Test User')
    await user.type(screen.getByLabelText(/cpf/i), '12345678901')
    await user.type(screen.getByLabelText(/^email$/i), 'test@example.com')
    await user.type(screen.getByLabelText(/senha/i), 'password123')

    // Submit form
    await user.click(screen.getByRole('button', { name: /criar usuário/i }))

    await waitFor(() => {
      expect(usersApi.createUser).toHaveBeenCalled()
      expect(mockOnSuccess).not.toHaveBeenCalled()
      expect(mockOnOpenChange).not.toHaveBeenCalledWith(false)
    })
  })

  it('disables form during submission', async () => {
    const user = userEvent.setup()
    // Make createUser hang to test loading state
    vi.mocked(usersApi.createUser).mockImplementation(() => new Promise(() => {}))

    render(
      <UserCreateDialog
        open={true}
        onOpenChange={mockOnOpenChange}
        onSuccess={mockOnSuccess}
      />
    )

    // Fill all required fields
    await user.type(screen.getByLabelText(/nome completo/i), 'Test User')
    await user.type(screen.getByLabelText(/cpf/i), '12345678901')
    await user.type(screen.getByLabelText(/^email$/i), 'test@example.com')
    await user.type(screen.getByLabelText(/senha/i), 'password123')

    // Submit form
    await user.click(screen.getByRole('button', { name: /criar usuário/i }))

    // Check that buttons are disabled during loading
    await waitFor(() => {
      const submitButton = screen.getByRole('button', { name: /criar usuário/i })
      const cancelButton = screen.getByRole('button', { name: /cancelar/i })
      expect(submitButton).toBeDisabled()
      expect(cancelButton).toBeDisabled()
    })
  })

  it('calls onOpenChange when cancel button is clicked', async () => {
    const user = userEvent.setup()

    render(
      <UserCreateDialog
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
