import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { renderHook } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthProvider, useAuth } from '@/components/providers/auth-provider'
import { authUserFixtures } from '@/src/test-utils/fixtures'

// Mock next/navigation
const mockPush = vi.fn()
const mockRefresh = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
  }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({}),
}))

describe('AuthProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    global.fetch = vi.fn()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('provides user data when session exists', async () => {
    vi.mocked(global.fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ user: authUserFixtures.admin }),
    } as Response)

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    })

    // Initially loading
    expect(result.current.isLoading).toBe(true)
    expect(result.current.user).toBeNull()

    // Wait for user to be loaded
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(result.current.user).toEqual(authUserFixtures.admin)
    expect(result.current.isAuthenticated).toBe(true)
  })

  it('sets user to null when session does not exist', async () => {
    vi.mocked(global.fetch).mockResolvedValueOnce({
      ok: false,
      status: 401,
    } as Response)

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    })

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(result.current.user).toBeNull()
    expect(result.current.isAuthenticated).toBe(false)
  })

  it('handles logout correctly', async () => {
    // Mock initial session fetch
    vi.mocked(global.fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ user: authUserFixtures.member }),
    } as Response)

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    })

    // Wait for user to be loaded
    await waitFor(() => {
      expect(result.current.user).toEqual(authUserFixtures.member)
    })

    // Mock logout request
    vi.mocked(global.fetch).mockResolvedValueOnce({
      ok: true,
    } as Response)

    // Call logout and wait for it to complete
    await waitFor(async () => {
      await result.current.logout()
    })

    // Wait for state to update
    await waitFor(() => {
      expect(result.current.user).toBeNull()
      expect(result.current.isAuthenticated).toBe(false)
    })

    // Should redirect to login
    expect(mockPush).toHaveBeenCalledWith('/login')
    expect(mockRefresh).toHaveBeenCalled()
  })

  it('refreshes user data when refreshUser is called', async () => {
    // Initial fetch
    vi.mocked(global.fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ user: authUserFixtures.member }),
    } as Response)

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    })

    await waitFor(() => {
      expect(result.current.user).toEqual(authUserFixtures.member)
    })

    // Mock refresh fetch
    vi.mocked(global.fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ user: authUserFixtures.admin }),
    } as Response)

    // Call refreshUser
    await result.current.refreshUser()

    await waitFor(() => {
      expect(result.current.user).toEqual(authUserFixtures.admin)
    })
  })

  it('throws error when useAuth is used outside AuthProvider', () => {
    // Suppress console.error for this test
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    expect(() => {
      renderHook(() => useAuth())
    }).toThrow('useAuth must be used within an AuthProvider')

    consoleError.mockRestore()
  })

  it('handles fetch errors gracefully', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    vi.mocked(global.fetch).mockRejectedValueOnce(new Error('Network error'))

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    })

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false)
    })

    expect(result.current.user).toBeNull()
    expect(result.current.isAuthenticated).toBe(false)

    consoleError.mockRestore()
  })
})
