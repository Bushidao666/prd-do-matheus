import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { useLogin, useLogout, useRequireAuth, useRequireRole } from '@/lib/auth/hooks'
import { authUserFixtures, loginResponseFixtures } from '@/src/test-utils/fixtures'
import { authClient } from '@/lib/auth/api'

// Mock the auth client
vi.mock('@/lib/auth/api', () => ({
  authClient: {
    login: vi.fn(),
    logout: vi.fn(),
  },
}))

// Mock the auth provider
vi.mock('@/components/providers/auth-provider', () => ({
  useAuth: vi.fn(),
}))

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

const { useAuth } = await import('@/components/providers/auth-provider')
const { toast } = await import('sonner')

describe('Auth Hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    global.fetch = vi.fn()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('useLogin', () => {
    it('successfully logs in a user', async () => {
      const mockRefreshUser = vi.fn()
      vi.mocked(useAuth).mockReturnValue({
        user: null,
        isLoading: false,
        isAuthenticated: false,
        logout: vi.fn(),
        refreshUser: mockRefreshUser,
      })

      vi.mocked(authClient.login).mockResolvedValueOnce(loginResponseFixtures.admin)
      vi.mocked(global.fetch).mockResolvedValueOnce({
        ok: true,
      } as Response)

      const { result } = renderHook(() => useLogin())

      expect(result.current.isLoading).toBe(false)

      const response = await result.current.login('admin@example.com', 'password123')

      // Should complete loading
      await waitFor(() => {
        expect(result.current.isLoading).toBe(false)
      })

      expect(response).toEqual(loginResponseFixtures.admin)
      expect(authClient.login).toHaveBeenCalledWith({
        email: 'admin@example.com',
        password: 'password123',
      })
      expect(mockRefreshUser).toHaveBeenCalled()
    })

    it('handles login errors', async () => {
      vi.mocked(useAuth).mockReturnValue({
        user: null,
        isLoading: false,
        isAuthenticated: false,
        logout: vi.fn(),
        refreshUser: vi.fn(),
      })

      const loginError = new Error('Invalid credentials')
      vi.mocked(authClient.login).mockRejectedValueOnce(loginError)

      const { result } = renderHook(() => useLogin())

      await expect(
        result.current.login('admin@example.com', 'wrong-password')
      ).rejects.toThrow('Invalid credentials')

      expect(result.current.isLoading).toBe(false)
    })
  })

  describe('useLogout', () => {
    it('successfully logs out a user', async () => {
      const mockLogoutContext = vi.fn().mockResolvedValueOnce(undefined)
      vi.mocked(useAuth).mockReturnValue({
        user: authUserFixtures.admin,
        isLoading: false,
        isAuthenticated: true,
        logout: mockLogoutContext,
        refreshUser: vi.fn(),
      })

      const { result } = renderHook(() => useLogout())

      expect(result.current.isLoading).toBe(false)

      await result.current.logout()

      expect(mockLogoutContext).toHaveBeenCalled()
      expect(toast.success).toHaveBeenCalledWith('Logout realizado com sucesso')
      expect(result.current.isLoading).toBe(false)
    })

    it('handles logout errors', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
      const mockLogoutContext = vi.fn().mockRejectedValueOnce(new Error('Logout failed'))

      vi.mocked(useAuth).mockReturnValue({
        user: authUserFixtures.admin,
        isLoading: false,
        isAuthenticated: true,
        logout: mockLogoutContext,
        refreshUser: vi.fn(),
      })

      const { result } = renderHook(() => useLogout())

      await result.current.logout()

      expect(toast.error).toHaveBeenCalledWith('Erro ao fazer logout')
      expect(result.current.isLoading).toBe(false)

      consoleError.mockRestore()
    })
  })

  describe('useRequireAuth', () => {
    it('returns authenticated user', () => {
      vi.mocked(useAuth).mockReturnValue({
        user: authUserFixtures.member,
        isLoading: false,
        isAuthenticated: true,
        logout: vi.fn(),
        refreshUser: vi.fn(),
      })

      const { result } = renderHook(() => useRequireAuth())

      expect(result.current.user).toEqual(authUserFixtures.member)
      expect(result.current.isLoading).toBe(false)
      expect(result.current.isAuthenticated).toBe(true)
    })

    it('returns null user when not authenticated', () => {
      vi.mocked(useAuth).mockReturnValue({
        user: null,
        isLoading: false,
        isAuthenticated: false,
        logout: vi.fn(),
        refreshUser: vi.fn(),
      })

      const { result } = renderHook(() => useRequireAuth())

      expect(result.current.user).toBeNull()
      expect(result.current.isLoading).toBe(false)
      expect(result.current.isAuthenticated).toBe(false)
    })
  })

  describe('useRequireRole', () => {
    it('returns true when user has required role', () => {
      vi.mocked(useAuth).mockReturnValue({
        user: authUserFixtures.admin,
        isLoading: false,
        isAuthenticated: true,
        logout: vi.fn(),
        refreshUser: vi.fn(),
      })

      const { result } = renderHook(() => useRequireRole(['ADMIN']))

      expect(result.current.user).toEqual(authUserFixtures.admin)
      expect(result.current.hasRole).toBe(true)
      expect(result.current.isAuthenticated).toBe(true)
    })

    it('returns false when user does not have required role', () => {
      vi.mocked(useAuth).mockReturnValue({
        user: authUserFixtures.member,
        isLoading: false,
        isAuthenticated: true,
        logout: vi.fn(),
        refreshUser: vi.fn(),
      })

      const { result } = renderHook(() => useRequireRole(['ADMIN']))

      expect(result.current.user).toEqual(authUserFixtures.member)
      expect(result.current.hasRole).toBe(false)
      expect(result.current.isAuthenticated).toBe(true)
    })

    it('returns false when user is not authenticated', () => {
      vi.mocked(useAuth).mockReturnValue({
        user: null,
        isLoading: false,
        isAuthenticated: false,
        logout: vi.fn(),
        refreshUser: vi.fn(),
      })

      const { result } = renderHook(() => useRequireRole(['ADMIN']))

      expect(result.current.user).toBeNull()
      expect(result.current.hasRole).toBe(false)
      expect(result.current.isAuthenticated).toBe(false)
    })

    it('returns true when user has one of multiple allowed roles', () => {
      vi.mocked(useAuth).mockReturnValue({
        user: authUserFixtures.partner,
        isLoading: false,
        isAuthenticated: true,
        logout: vi.fn(),
        refreshUser: vi.fn(),
      })

      const { result } = renderHook(() => useRequireRole(['ADMIN', 'PARTNER']))

      expect(result.current.hasRole).toBe(true)
    })
  })
})
