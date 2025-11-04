import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  fetchRewards,
  fetchReward,
  createReward,
  updateReward,
  deleteReward
} from '@/lib/api/rewards'
import type {
  RewardsListResponse,
  Reward,
  CreateRewardPayload,
  UpdateRewardPayload
} from '@/lib/api/rewards'

// Mock the apiRequest function
vi.mock('@/lib/api/client', () => ({
  apiRequest: vi.fn()
}))

import { apiRequest } from '@/lib/api/client'

describe('Rewards API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('fetchRewards', () => {
    it('calls the correct endpoint with filters', async () => {
      const mockResponse: RewardsListResponse = {
        data: [],
        meta: {
          total: 0,
          page: 1,
          pageSize: 10,
          totalPages: 0
        }
      }

      vi.mocked(apiRequest).mockResolvedValueOnce(mockResponse)

      const filters = {
        partnerId: 'partner-123',
        category: 'electronics',
        status: 'ACTIVE' as const,
        page: 1,
        pageSize: 20
      }

      const result = await fetchRewards(filters)

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/rewards',
        expect.any(Object), // RewardsListResponseSchema
        {
          method: 'GET',
          query: filters,
          cache: 'no-store'
        }
      )
      expect(result).toEqual(mockResponse)
    })

    it('works with empty filters', async () => {
      const mockResponse: RewardsListResponse = {
        data: [],
        meta: {
          total: 0,
          page: 1,
          pageSize: 10,
          totalPages: 0
        }
      }

      vi.mocked(apiRequest).mockResolvedValueOnce(mockResponse)

      await fetchRewards()

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/rewards',
        expect.any(Object),
        {
          method: 'GET',
          query: {},
          cache: 'no-store'
        }
      )
    })
  })

  describe('fetchReward', () => {
    it('fetches a single reward by ID', async () => {
      const mockReward: Reward = {
        id: 'reward-123',
        partnerId: 'partner-123',
        name: 'Test Reward',
        description: 'Test description',
        imageUrl: 'https://example.com/image.jpg',
        category: 'electronics',
        pointsCost: 1000,
        stock: 50,
        status: 'ACTIVE',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      }

      vi.mocked(apiRequest).mockResolvedValueOnce(mockReward)

      const result = await fetchReward('reward-123')

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/rewards/reward-123',
        expect.any(Object), // RewardSchema
        {
          method: 'GET',
          cache: 'no-store'
        }
      )
      expect(result).toEqual(mockReward)
    })
  })

  describe('createReward', () => {
    it('creates a new reward with correct data', async () => {
      const payload: CreateRewardPayload = {
        partnerId: 'partner-123',
        name: 'New Reward',
        description: 'A new reward',
        imageUrl: 'https://example.com/image.jpg',
        category: 'electronics',
        pointsCost: 500,
        stock: 100,
        status: 'ACTIVE'
      }

      const mockCreatedReward: Reward = {
        id: 'reward-new',
        ...payload,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      }

      vi.mocked(apiRequest).mockResolvedValueOnce(mockCreatedReward)

      const result = await createReward(payload)

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/rewards',
        expect.any(Object), // RewardSchema
        {
          method: 'POST',
          body: payload
        }
      )
      expect(result).toEqual(mockCreatedReward)
    })
  })

  describe('updateReward', () => {
    it('updates an existing reward', async () => {
      const rewardId = 'reward-123'
      const payload: UpdateRewardPayload = {
        name: 'Updated Reward',
        pointsCost: 750,
        status: 'INACTIVE'
      }

      const mockUpdatedReward: Reward = {
        id: rewardId,
        partnerId: 'partner-123',
        name: 'Updated Reward',
        description: 'Test description',
        imageUrl: 'https://example.com/image.jpg',
        category: 'electronics',
        pointsCost: 750,
        stock: 50,
        status: 'INACTIVE',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-02T00:00:00Z'
      }

      vi.mocked(apiRequest).mockResolvedValueOnce(mockUpdatedReward)

      const result = await updateReward(rewardId, payload)

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/rewards/reward-123',
        expect.any(Object), // RewardSchema
        {
          method: 'PATCH',
          body: payload
        }
      )
      expect(result).toEqual(mockUpdatedReward)
    })
  })

  describe('deleteReward', () => {
    it('deletes a reward by ID', async () => {
      vi.mocked(apiRequest).mockResolvedValueOnce(undefined)

      const result = await deleteReward('reward-123')

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/rewards/reward-123',
        expect.any(Object), // z.void()
        {
          method: 'DELETE'
        }
      )
      expect(result).toBeUndefined()
    })
  })
})
