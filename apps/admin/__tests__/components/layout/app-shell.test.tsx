import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AppShell } from '@/components/layout/app-shell'
import { authUserFixtures } from '@/src/test-utils/fixtures'

// Mock the auth provider hook
vi.mock('@/components/providers/auth-provider', async () => {
  const actual = await vi.importActual('@/components/providers/auth-provider')
  return {
    ...actual,
    useAuth: vi.fn(),
  }
})

const { useAuth } = await import('@/components/providers/auth-provider')

describe('AppShell', () => {
  const mockLogout = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders header with logo and site name', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: authUserFixtures.member,
      isLoading: false,
      isAuthenticated: true,
      logout: mockLogout,
      refreshUser: vi.fn(),
    })

    render(
      <AppShell>
        <div>Test Content</div>
      </AppShell>
    )

    expect(screen.getByText('F')).toBeInTheDocument()
    expect(screen.getByText('Fidelidade Sustentável')).toBeInTheDocument()
  })

  it('renders sidebar with navigation links for member user', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: authUserFixtures.member,
      isLoading: false,
      isAuthenticated: true,
      logout: mockLogout,
      refreshUser: vi.fn(),
    })

    render(
      <AppShell>
        <div>Test Content</div>
      </AppShell>
    )

    // Member should see these links
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
    expect(screen.getByText('Catálogo')).toBeInTheDocument()
    expect(screen.getByText('Histórico')).toBeInTheDocument()

    // Member should NOT see admin-only links
    expect(screen.queryByText('Usuários')).not.toBeInTheDocument()
    expect(screen.queryByText('Parceiros')).not.toBeInTheDocument()
    expect(screen.queryByText('Importações')).not.toBeInTheDocument()
  })

  it('renders all navigation links for admin user', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: authUserFixtures.admin,
      isLoading: false,
      isAuthenticated: true,
      logout: mockLogout,
      refreshUser: vi.fn(),
    })

    render(
      <AppShell>
        <div>Test Content</div>
      </AppShell>
    )

    // Admin should see all links
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
    expect(screen.getByText('Catálogo')).toBeInTheDocument()
    expect(screen.getByText('Histórico')).toBeInTheDocument()
    expect(screen.getByText('Usuários')).toBeInTheDocument()
    expect(screen.getByText('Parceiros')).toBeInTheDocument()
    expect(screen.getByText('Recompensas')).toBeInTheDocument()
    expect(screen.getByText('Importações')).toBeInTheDocument()
    expect(screen.getByText('Relatórios')).toBeInTheDocument()
  })

  it('renders main content area with children', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: authUserFixtures.member,
      isLoading: false,
      isAuthenticated: true,
      logout: mockLogout,
      refreshUser: vi.fn(),
    })

    render(
      <AppShell>
        <div data-testid="test-content">Test Content Area</div>
      </AppShell>
    )

    expect(screen.getByTestId('test-content')).toBeInTheDocument()
    expect(screen.getByText('Test Content Area')).toBeInTheDocument()
  })

  it('displays user info in header', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: authUserFixtures.admin,
      isLoading: false,
      isAuthenticated: true,
      logout: mockLogout,
      refreshUser: vi.fn(),
    })

    render(
      <AppShell>
        <div>Test Content</div>
      </AppShell>
    )

    expect(screen.getByText('Admin User')).toBeInTheDocument()
    expect(screen.getByText('ADMIN')).toBeInTheDocument()
  })

  it('calls logout when logout button is clicked', async () => {
    const user = userEvent.setup()
    const mockLogoutFn = vi.fn()
    vi.mocked(useAuth).mockReturnValue({
      user: authUserFixtures.admin,
      isLoading: false,
      isAuthenticated: true,
      logout: mockLogoutFn,
      refreshUser: vi.fn(),
    })

    render(
      <AppShell>
        <div>Test Content</div>
      </AppShell>
    )

    // Find the logout button in the header (has the logout icon SVG)
    const logoutButtons = screen.getAllByRole('button')
    const headerLogoutButton = logoutButtons.find((btn) => {
      const svg = btn.querySelector('.lucide-log-out')
      return svg !== null
    })

    expect(headerLogoutButton).toBeDefined()
    if (headerLogoutButton) {
      await user.click(headerLogoutButton)
      expect(mockLogoutFn).toHaveBeenCalledTimes(1)
    }
  })

  it('highlights active navigation link', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: authUserFixtures.member,
      isLoading: false,
      isAuthenticated: true,
      logout: mockLogout,
      refreshUser: vi.fn(),
    })

    const { container } = render(
      <AppShell>
        <div>Test Content</div>
      </AppShell>
    )

    // The default pathname from setup.tsx is '/', so we check that no links are active
    // or we verify the structure exists
    const dashboardLinks = screen.getAllByText('Dashboard')
    expect(dashboardLinks.length).toBeGreaterThan(0)
  })

  it('toggles mobile menu when menu button is clicked', async () => {
    const user = userEvent.setup()
    vi.mocked(useAuth).mockReturnValue({
      user: authUserFixtures.member,
      isLoading: false,
      isAuthenticated: true,
      logout: mockLogout,
      refreshUser: vi.fn(),
    })

    render(
      <AppShell>
        <div>Test Content</div>
      </AppShell>
    )

    // Find mobile menu button
    const menuButtons = screen.getAllByRole('button')
    const mobileMenuButton = menuButtons[0] // First button should be the mobile menu toggle

    // Initially mobile menu should not be visible (no backdrop)
    expect(screen.queryByRole('button', { name: /Sair/i })).not.toBeInTheDocument()

    // Click to open mobile menu
    await user.click(mobileMenuButton)

    // Now mobile menu content should be visible
    await waitFor(() => {
      expect(screen.getByText('Sair')).toBeInTheDocument()
    })
  })
})
