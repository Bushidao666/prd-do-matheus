import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  fetchUsers,
  fetchUser,
  createUser,
  updateUser,
  deleteUser
} from '@/lib/api/users'
import type { UsersListResponse, User, CreateUserPayload, UpdateUserPayload } from '@/lib/api/users'

// Mock the apiRequest function
vi.mock('@/lib/api/client', () => ({
  apiRequest: vi.fn()
}))

import { apiRequest } from '@/lib/api/client'

describe('Users API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('fetchUsers', () => {
    it('calls endpoint with correct parameters when no filters are provided', async () => {
      const mockResponse: UsersListResponse = {
        data: [],
        meta: {
          total: 0,
          page: 1,
          pageSize: 20,
          totalPages: 0
        }
      }

      vi.mocked(apiRequest).mockResolvedValue(mockResponse)

      const result = await fetchUsers()

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/users',
        expect.any(Object),
        {
          method: 'GET',
          query: {},
          cache: 'no-store'
        }
      )
      expect(result).toEqual(mockResponse)
    })

    it('calls endpoint with filters when provided', async () => {
      const mockResponse: UsersListResponse = {
        data: [
          {
            id: '1',
            name: 'Test User',
            cpf: '123.456.789-00',
            email: 'test@example.com',
            phone: null,
            address: null,
            role: 'ADMIN',
            status: 'ACTIVE',
            createdAt: '2024-01-01T00:00:00Z',
            updatedAt: '2024-01-01T00:00:00Z'
          }
        ],
        meta: {
          total: 1,
          page: 1,
          pageSize: 20,
          totalPages: 1
        }
      }

      vi.mocked(apiRequest).mockResolvedValue(mockResponse)

      const filters = {
        role: 'ADMIN' as const,
        status: 'ACTIVE' as const,
        search: 'Test',
        page: 1,
        pageSize: 20
      }

      const result = await fetchUsers(filters)

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/users',
        expect.any(Object),
        {
          method: 'GET',
          query: filters,
          cache: 'no-store'
        }
      )
      expect(result).toEqual(mockResponse)
    })
  })

  describe('fetchUser', () => {
    it('fetches user by ID and returns correct user', async () => {
      const mockUser: User = {
        id: 'user-123',
        name: 'John Doe',
        cpf: '123.456.789-00',
        email: 'john@example.com',
        phone: '+55 11 99999-9999',
        address: '123 Main St',
        role: 'MEMBER',
        status: 'ACTIVE',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      }

      vi.mocked(apiRequest).mockResolvedValue(mockUser)

      const result = await fetchUser('user-123')

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/users/user-123',
        expect.any(Object),
        {
          method: 'GET',
          cache: 'no-store'
        }
      )
      expect(result).toEqual(mockUser)
    })
  })

  describe('createUser', () => {
    it('sends correct data when creating a user', async () => {
      // Fixed: Changed passwordHash to password to match API contract
      const payload: CreateUserPayload = {
        name: 'Jane Doe',
        cpf: '987.654.321-00',
        email: 'jane@example.com',
        password: 'plain-text-password', // Fixed: backend will hash this
        phone: '+55 11 88888-8888',
        address: '456 Side St',
        role: 'PARTNER',
        status: 'ACTIVE'
      }

      const mockUser: User = {
        id: 'user-456',
        name: payload.name,
        cpf: payload.cpf,
        email: payload.email,
        phone: payload.phone,
        address: payload.address,
        role: 'PARTNER',
        status: 'ACTIVE',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      }

      vi.mocked(apiRequest).mockResolvedValue(mockUser)

      const result = await createUser(payload)

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/users',
        expect.any(Object),
        {
          method: 'POST',
          body: payload
        }
      )
      expect(result).toEqual(mockUser)
    })
  })

  describe('updateUser', () => {
    it('calls PATCH with correct ID and payload', async () => {
      const userId = 'user-789'
      const payload: UpdateUserPayload = {
        name: 'Updated Name',
        status: 'SUSPENDED'
      }

      const mockUser: User = {
        id: userId,
        name: 'Updated Name',
        cpf: '123.456.789-00',
        email: 'user@example.com',
        phone: null,
        address: null,
        role: 'MEMBER',
        status: 'SUSPENDED',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-02T00:00:00Z'
      }

      vi.mocked(apiRequest).mockResolvedValue(mockUser)

      const result = await updateUser(userId, payload)

      expect(apiRequest).toHaveBeenCalledWith(
        `/api/users/${userId}`,
        expect.any(Object),
        {
          method: 'PATCH',
          body: payload
        }
      )
      expect(result).toEqual(mockUser)
    })
  })

  describe('deleteUser', () => {
    it('calls DELETE with correct ID', async () => {
      const userId = 'user-delete-123'

      vi.mocked(apiRequest).mockResolvedValue(undefined)

      const result = await deleteUser(userId)

      expect(apiRequest).toHaveBeenCalledWith(
        `/api/users/${userId}`,
        expect.any(Object),
        {
          method: 'DELETE'
        }
      )
      expect(result).toBeUndefined()
    })
  })
})
