import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@/src/test-utils'
import userEvent from '@testing-library/user-event'
import { UserCreateDialog } from '@/components/users/user-create-dialog'
import { UserEditDialog } from '@/components/users/user-edit-dialog'
import * as usersApi from '@/lib/api/users'
import { userFixtures } from '@/src/test-utils/fixtures'

// Mock the users API module
vi.mock('@/lib/api/users', () => ({
  createUser: vi.fn(),
  updateUser: vi.fn(),
  fetchUser: vi.fn(),
}))

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

describe('User Dialogs', () => {
  const mockOnOpenChange = vi.fn()
  const mockOnSuccess = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('UserCreateDialog', () => {
    it('renders form correctly with all required fields', () => {
      render(
        <UserCreateDialog
          open={true}
          onOpenChange={mockOnOpenChange}
          onSuccess={mockOnSuccess}
        />
      )

      expect(screen.getByText('Criar Novo Usuário')).toBeInTheDocument()
      expect(screen.getByPlaceholderText(/joão da silva/i)).toBeInTheDocument()
      expect(screen.getByPlaceholderText(/12345678901/i)).toBeInTheDocument()
      expect(screen.getByPlaceholderText(/joao@exemplo.com/i)).toBeInTheDocument()
      expect(screen.getByPlaceholderText(/11987654321/i)).toBeInTheDocument()
      expect(screen.getByPlaceholderText(/••••••/i)).toBeInTheDocument()
      // Role field has default value of "MEMBER" so it shows "Membro" not the placeholder
      expect(screen.getByRole('button', { name: /membro/i })).toBeInTheDocument()
    })

    it('validates email format correctly', async () => {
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

    it('validates CPF format correctly (11 digits only)', async () => {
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

      await user.type(cpfInput, '123')
      await user.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText(/CPF deve ter 11 dígitos/i)).toBeInTheDocument()
      })
    })

    it('submits form and calls API correctly on valid data', async () => {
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

      await user.type(screen.getByPlaceholderText(/joão da silva/i), 'Test User')
      await user.type(screen.getByPlaceholderText(/12345678901/i), '12345678901')
      await user.type(screen.getByPlaceholderText(/joao@exemplo.com/i), 'test@example.com')
      await user.type(screen.getByPlaceholderText(/••••••/i), 'password123')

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

    it('shows loading state and disables buttons during submission', async () => {
      const user = userEvent.setup()
      vi.mocked(usersApi.createUser).mockImplementation(() => new Promise(() => {}))

      render(
        <UserCreateDialog
          open={true}
          onOpenChange={mockOnOpenChange}
          onSuccess={mockOnSuccess}
        />
      )

      await user.type(screen.getByPlaceholderText(/joão da silva/i), 'Test User')
      await user.type(screen.getByPlaceholderText(/12345678901/i), '12345678901')
      await user.type(screen.getByPlaceholderText(/joao@exemplo.com/i), 'test@example.com')
      await user.type(screen.getByPlaceholderText(/••••••/i), 'password123')

      await user.click(screen.getByRole('button', { name: /criar usuário/i }))

      await waitFor(() => {
        const submitButton = screen.getByRole('button', { name: /criar usuário/i })
        const cancelButton = screen.getByRole('button', { name: /cancelar/i })
        expect(submitButton).toBeDisabled()
        expect(cancelButton).toBeDisabled()
      })
    })

    it('handles errors correctly and shows error message', async () => {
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

      await user.type(screen.getByPlaceholderText(/joão da silva/i), 'Test User')
      await user.type(screen.getByPlaceholderText(/12345678901/i), '12345678901')
      await user.type(screen.getByPlaceholderText(/joao@exemplo.com/i), 'test@example.com')
      await user.type(screen.getByPlaceholderText(/••••••/i), 'password123')

      await user.click(screen.getByRole('button', { name: /criar usuário/i }))

      await waitFor(() => {
        expect(usersApi.createUser).toHaveBeenCalled()
        expect(mockOnSuccess).not.toHaveBeenCalled()
        expect(mockOnOpenChange).not.toHaveBeenCalledWith(false)
      })
    })

    it('closes dialog on success', async () => {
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

      await user.type(screen.getByPlaceholderText(/joão da silva/i), 'Test User')
      await user.type(screen.getByPlaceholderText(/12345678901/i), '12345678901')
      await user.type(screen.getByPlaceholderText(/joao@exemplo.com/i), 'test@example.com')
      await user.type(screen.getByPlaceholderText(/••••••/i), 'password123')

      await user.click(screen.getByRole('button', { name: /criar usuário/i }))

      await waitFor(() => {
        expect(mockOnOpenChange).toHaveBeenCalledWith(false)
      })
    })
  })

  describe('UserEditDialog', () => {
    it('loads and displays user data correctly', async () => {
      const mockUser = userFixtures.member
      vi.mocked(usersApi.fetchUser).mockResolvedValue(mockUser)

      render(
        <UserEditDialog
          userId={mockUser.id}
          open={true}
          onOpenChange={mockOnOpenChange}
          onSuccess={mockOnSuccess}
        />
      )

      await waitFor(() => {
        expect(usersApi.fetchUser).toHaveBeenCalledWith(mockUser.id)
        expect(screen.getByDisplayValue(mockUser.name)).toBeInTheDocument()
        expect(screen.getByDisplayValue(mockUser.email)).toBeInTheDocument()
        expect(screen.getByDisplayValue(mockUser.cpf)).toBeInTheDocument()
      })
    })

    it('shows loading skeleton while fetching user data', async () => {
      const mockUser = userFixtures.member
      vi.mocked(usersApi.fetchUser).mockImplementation(() => new Promise(() => {}))

      render(
        <UserEditDialog
          userId={mockUser.id}
          open={true}
          onOpenChange={mockOnOpenChange}
          onSuccess={mockOnSuccess}
        />
      )

      // Check for skeleton loading state by checking the dialog is open but form is not visible
      expect(screen.getByText('Editar Usuário')).toBeInTheDocument()
      // The form should not be rendered yet during loading
      expect(screen.queryByRole('button', { name: /salvar alterações/i })).not.toBeInTheDocument()
    })

    it('updates user data correctly and calls API with proper payload', async () => {
      const user = userEvent.setup()
      const mockUser = userFixtures.member
      const updatedUser = { ...mockUser, name: 'Updated Name' }

      vi.mocked(usersApi.fetchUser).mockResolvedValue(mockUser)
      vi.mocked(usersApi.updateUser).mockResolvedValue(updatedUser)

      render(
        <UserEditDialog
          userId={mockUser.id}
          open={true}
          onOpenChange={mockOnOpenChange}
          onSuccess={mockOnSuccess}
        />
      )

      await waitFor(() => {
        expect(screen.getByDisplayValue(mockUser.name)).toBeInTheDocument()
      })

      const nameInput = screen.getByDisplayValue(mockUser.name)
      await user.clear(nameInput)
      await user.type(nameInput, 'Updated Name')

      await user.click(screen.getByRole('button', { name: /salvar alterações/i }))

      await waitFor(() => {
        expect(usersApi.updateUser).toHaveBeenCalledWith(
          mockUser.id,
          expect.objectContaining({
            name: 'Updated Name',
            email: mockUser.email,
            role: mockUser.role,
            status: mockUser.status,
          })
        )
        expect(mockOnSuccess).toHaveBeenCalled()
        expect(mockOnOpenChange).toHaveBeenCalledWith(false)
      })
    })
  })
})
