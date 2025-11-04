import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@/src/test-utils'
import UsersPage from '@/app/(admin)/users/page'
import { mockUser, mockMemberUser } from '@/src/test-utils/mocks'

// Mock the auth provider
vi.mock('@/components/providers/auth-provider', () => ({
  useAuth: vi.fn(() => ({
    user: mockUser,
    isLoading: false,
  })),
}))

// Mock the API functions
vi.mock('@/lib/api/users', () => ({
  fetchUsers: vi.fn(),
}))

// Mock toast
vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}))

// Import mocked functions
import { useAuth } from '@/components/providers/auth-provider'
import { fetchUsers } from '@/lib/api/users'

describe('UsersPage - Smoke Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    // Setup default mock implementations
    const mockUseAuth = useAuth as any
    mockUseAuth.mockReturnValue({
      user: mockUser,
      isLoading: false,
    })

    const mockFetchUsers = fetchUsers as any
    mockFetchUsers.mockResolvedValue({
      data: [
        mockUser,
        mockMemberUser,
      ],
      meta: {
        page: 1,
        pageSize: 20,
        totalPages: 1,
        totalCount: 2,
      },
    })
  })

  it('renders users table without crashing', async () => {
    render(<UsersPage />)

    await waitFor(() => {
      expect(screen.getByText('Gerenciar Usuários')).toBeInTheDocument()
    })
  })

  it('shows correct table columns', async () => {
    render(<UsersPage />)

    await waitFor(() => {
      expect(screen.getByText('Usuário')).toBeInTheDocument()
      expect(screen.getByText('CPF')).toBeInTheDocument()
      expect(screen.getByText('Email')).toBeInTheDocument()
      expect(screen.getByText('Função')).toBeInTheDocument()
      expect(screen.getByText('Status')).toBeInTheDocument()
      expect(screen.getByText('Ações')).toBeInTheDocument()
    })
  })

  it('shows "Create User" button', () => {
    render(<UsersPage />)

    const createButton = screen.getByRole('button', { name: /novo usuário/i })
    expect(createButton).toBeInTheDocument()
  })

  it('handles loading state correctly', () => {
    const mockFetchUsers = fetchUsers as any
    // Mock a slow API call
    mockFetchUsers.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ data: [], meta: { page: 1, pageSize: 20, totalPages: 1, totalCount: 0 } }), 1000))
    )

    render(<UsersPage />)

    // During loading, should show the page title
    expect(screen.getByText('Gerenciar Usuários')).toBeInTheDocument()
  })
})
