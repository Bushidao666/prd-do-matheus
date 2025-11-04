import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  getRewardDetail,
  createRedemption,
  getMyRedemptions,
  getAdminRedemptions,
  approveRedemption,
  rejectRedemption,
  dispatchRedemption
} from '@/lib/api/redemptions'
import type {
  RewardDetail,
  CreateRedemptionPayload,
  CreateRedemptionResponse,
  Redemption,
  RedemptionHistoryResponse,
  ApproveRedemptionPayload,
  RejectRedemptionPayload,
  DispatchRedemptionPayload
} from '@/lib/api/redemptions'

// Mock the apiRequest function
vi.mock('@/lib/api/client', () => ({
  apiRequest: vi.fn()
}))

import { apiRequest } from '@/lib/api/client'

describe('Redemptions API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getRewardDetail', () => {
    it('fetches reward detail by ID', async () => {
      const mockRewardDetail: RewardDetail = {
        id: 'reward-123',
        partnerId: 'partner-123',
        name: 'Test Reward',
        description: 'Test description',
        imageUrl: 'https://example.com/image.jpg',
        category: 'electronics',
        pointsCost: 1000,
        stock: 50,
        status: 'ACTIVE',
        partner: {
          id: 'partner-123',
          name: 'Test Partner',
          whatsapp: '+5511999999999',
          email: 'partner@test.com',
          phone: '+5511999999999',
          logoUrl: 'https://example.com/logo.jpg'
        },
        terms: 'Terms and conditions',
        dispatchChannel: 'WHATSAPP',
        dispatchInstructions: 'Send via WhatsApp',
        quantityLimit: {
          min: 1,
          max: 5
        }
      }

      vi.mocked(apiRequest).mockResolvedValueOnce(mockRewardDetail)

      const result = await getRewardDetail('reward-123')

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/catalog/reward-123',
        expect.any(Object), // RewardDetailSchema
        {
          method: 'GET',
          headers: undefined,
          cache: 'no-store'
        }
      )
      expect(result).toEqual(mockRewardDetail)
    })
  })

  describe('createRedemption', () => {
    it('creates a new redemption with correct data', async () => {
      const payload: CreateRedemptionPayload = {
        rewardId: 'reward-123',
        quantity: 2,
        notes: 'Please deliver ASAP'
      }

      const mockResponse: CreateRedemptionResponse = {
        redemption: {
          id: 'redemption-new',
          status: 'REQUESTED',
          quantity: 2,
          totalPoints: 2000,
          requestedAt: '2024-01-01T00:00:00Z',
          approvedAt: null,
          dispatchedAt: null,
          notes: 'Please deliver ASAP',
          reward: {
            id: 'reward-123',
            name: 'Test Reward',
            pointsCost: 1000,
            partnerId: 'partner-123'
          }
        },
        balances: {
          before: 5000,
          after: 3000
        }
      }

      vi.mocked(apiRequest).mockResolvedValueOnce(mockResponse)

      const result = await createRedemption(payload)

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/redemptions',
        expect.any(Object), // CreateRedemptionResponseSchema
        {
          method: 'POST',
          body: payload,
          headers: undefined,
          cache: 'no-store'
        }
      )
      expect(result).toEqual(mockResponse)
    })
  })

  describe('getMyRedemptions', () => {
    it('fetches user redemptions with filters', async () => {
      const mockResponse: RedemptionHistoryResponse = {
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
        status: 'APPROVED' as const,
        page: 1,
        pageSize: 20
      }

      const result = await getMyRedemptions(filters)

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/redemptions/me',
        expect.any(Object), // RedemptionHistoryResponseSchema
        {
          method: 'GET',
          query: filters,
          headers: undefined,
          cache: 'no-store'
        }
      )
      expect(result).toEqual(mockResponse)
    })
  })

  describe('getAdminRedemptions', () => {
    it('fetches all redemptions as admin with filters', async () => {
      const mockResponse: RedemptionHistoryResponse = {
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
        rewardId: 'reward-123',
        userId: 'user-456',
        status: 'REQUESTED' as const,
        page: 1,
        pageSize: 20
      }

      const result = await getAdminRedemptions(filters)

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/redemptions',
        expect.any(Object), // RedemptionHistoryResponseSchema
        {
          method: 'GET',
          query: filters,
          headers: undefined,
          cache: 'no-store'
        }
      )
      expect(result).toEqual(mockResponse)
    })
  })

  describe('approveRedemption', () => {
    it('approves a redemption', async () => {
      const redemptionId = 'redemption-123'
      const payload: ApproveRedemptionPayload = {
        notes: 'Approved for delivery'
      }

      const mockApprovedRedemption: Redemption = {
        id: redemptionId,
        status: 'APPROVED',
        quantity: 1,
        totalPoints: 1000,
        requestedAt: '2024-01-01T00:00:00Z',
        approvedAt: '2024-01-02T00:00:00Z',
        dispatchedAt: null,
        notes: 'Approved for delivery',
        reward: {
          id: 'reward-123',
          name: 'Test Reward',
          pointsCost: 1000,
          partnerId: 'partner-123'
        }
      }

      vi.mocked(apiRequest).mockResolvedValueOnce(mockApprovedRedemption)

      const result = await approveRedemption(redemptionId, payload)

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/redemptions/redemption-123/approve',
        expect.any(Object), // RedemptionSchema
        {
          method: 'PATCH',
          body: payload,
          headers: undefined,
          cache: 'no-store'
        }
      )
      expect(result).toEqual(mockApprovedRedemption)
      expect(result.status).toBe('APPROVED')
    })
  })

  describe('rejectRedemption', () => {
    it('rejects a redemption with a reason', async () => {
      const redemptionId = 'redemption-123'
      const payload: RejectRedemptionPayload = {
        reason: 'Out of stock'
      }

      const mockRejectedRedemption: Redemption = {
        id: redemptionId,
        status: 'REJECTED',
        quantity: 1,
        totalPoints: 1000,
        requestedAt: '2024-01-01T00:00:00Z',
        approvedAt: null,
        dispatchedAt: null,
        notes: 'Out of stock',
        reward: {
          id: 'reward-123',
          name: 'Test Reward',
          pointsCost: 1000,
          partnerId: 'partner-123'
        }
      }

      vi.mocked(apiRequest).mockResolvedValueOnce(mockRejectedRedemption)

      const result = await rejectRedemption(redemptionId, payload)

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/redemptions/redemption-123/reject',
        expect.any(Object), // RedemptionSchema
        {
          method: 'PATCH',
          body: payload,
          headers: undefined,
          cache: 'no-store'
        }
      )
      expect(result).toEqual(mockRejectedRedemption)
      expect(result.status).toBe('REJECTED')
    })
  })

  describe('dispatchRedemption', () => {
    it('dispatches a redemption', async () => {
      const redemptionId = 'redemption-123'
      const payload: DispatchRedemptionPayload = {
        channel: 'WHATSAPP',
        message: 'Your reward is on the way!'
      }

      const mockDispatchedRedemption: Redemption = {
        id: redemptionId,
        status: 'DISPATCHED',
        quantity: 1,
        totalPoints: 1000,
        requestedAt: '2024-01-01T00:00:00Z',
        approvedAt: '2024-01-02T00:00:00Z',
        dispatchedAt: '2024-01-03T00:00:00Z',
        notes: null,
        reward: {
          id: 'reward-123',
          name: 'Test Reward',
          pointsCost: 1000,
          partnerId: 'partner-123'
        }
      }

      vi.mocked(apiRequest).mockResolvedValueOnce(mockDispatchedRedemption)

      const result = await dispatchRedemption(redemptionId, payload)

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/redemptions/redemption-123/dispatch',
        expect.any(Object), // RedemptionSchema
        {
          method: 'PATCH',
          body: payload,
          headers: undefined,
          cache: 'no-store'
        }
      )
      expect(result).toEqual(mockDispatchedRedemption)
      expect(result.status).toBe('DISPATCHED')
    })
  })
})
