import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  fetchLedgerSummary,
  fetchLedgerActivities,
  manualAdjustPoints
} from '@/lib/api/ledger'
import type {
  LedgerSummary,
  LedgerActivitiesResponse,
  ManualAdjustPayload,
  ManualAdjustResponse
} from '@/lib/api/ledger'

// Mock the apiRequest function
vi.mock('@/lib/api/client', () => ({
  apiRequest: vi.fn()
}))

import { apiRequest } from '@/lib/api/client'

describe('Ledger API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('fetchLedgerSummary', () => {
    it('fetches ledger summary', async () => {
      const mockSummary: LedgerSummary = {
        balance: 5000,
        lifetimeEarned: 10000,
        lifetimeRedeemed: 5000,
        expiringSoon: [
          {
            amount: 500,
            expiresAt: '2024-12-31T23:59:59Z'
          }
        ],
        updatedAt: '2024-01-01T00:00:00Z'
      }

      vi.mocked(apiRequest).mockResolvedValueOnce(mockSummary)

      const result = await fetchLedgerSummary()

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/ledger/summary',
        expect.any(Object), // LedgerSummarySchema
        {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store'
        }
      )
      expect(result).toEqual(mockSummary)
    })

    it('handles empty expiringSoon array', async () => {
      const mockSummary: LedgerSummary = {
        balance: 5000,
        lifetimeEarned: 10000,
        lifetimeRedeemed: 5000,
        expiringSoon: [],
        updatedAt: '2024-01-01T00:00:00Z'
      }

      vi.mocked(apiRequest).mockResolvedValueOnce(mockSummary)

      const result = await fetchLedgerSummary()

      expect(result.expiringSoon).toEqual([])
    })
  })

  describe('fetchLedgerActivities', () => {
    it('fetches ledger activities with filters', async () => {
      const mockResponse: LedgerActivitiesResponse = {
        items: [
          {
            id: 'activity-1',
            type: 'EARN',
            title: 'Points Earned',
            description: 'Completed a task',
            points: 100,
            balanceAfter: 5100,
            category: 'task',
            partner: {
              id: 'partner-123',
              name: 'Test Partner'
            },
            occurredAt: '2024-01-01T00:00:00Z'
          }
        ],
        nextCursor: 'cursor-123',
        total: 50
      }

      vi.mocked(apiRequest).mockResolvedValueOnce(mockResponse)

      const filters = {
        partnerId: 'partner-123',
        category: 'task',
        cursor: 'prev-cursor',
        limit: 20
      }

      const result = await fetchLedgerActivities(filters)

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/ledger/activities',
        expect.any(Object), // LedgerActivitiesResponseSchema
        {
          method: 'GET',
          query: filters,
          cache: 'no-store'
        }
      )
      expect(result).toEqual(mockResponse)
    })

    it('works with empty filters', async () => {
      const mockResponse: LedgerActivitiesResponse = {
        items: [],
        nextCursor: null,
        total: 0
      }

      vi.mocked(apiRequest).mockResolvedValueOnce(mockResponse)

      await fetchLedgerActivities()

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/ledger/activities',
        expect.any(Object),
        {
          method: 'GET',
          query: {},
          cache: 'no-store'
        }
      )
    })
  })

  describe('manualAdjustPoints', () => {
    it('creates a manual points adjustment', async () => {
      const payload: ManualAdjustPayload = {
        userId: 'user-123',
        deltaPoints: 500,
        reason: 'Bonus points',
        description: 'Special promotion bonus'
      }

      const mockResponse: ManualAdjustResponse = {
        entry: {
          id: 'entry-123',
          userId: 'user-123',
          createdById: 'admin-456',
          redemptionId: null,
          importBatchId: null,
          type: 'ADJUSTMENT',
          points: 500,
          description: 'Special promotion bonus',
          metadata: { reason: 'Bonus points' },
          createdAt: '2024-01-01T00:00:00Z'
        },
        balance: 5500
      }

      vi.mocked(apiRequest).mockResolvedValueOnce(mockResponse)

      const result = await manualAdjustPoints(payload)

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/ledger/manual-adjust',
        expect.any(Object), // ManualAdjustResponseSchema
        {
          method: 'POST',
          body: payload,
          cache: 'no-store'
        }
      )
      expect(result).toEqual(mockResponse)
      expect(result.entry.type).toBe('ADJUSTMENT')
    })

    it('handles negative adjustments', async () => {
      const payload: ManualAdjustPayload = {
        userId: 'user-123',
        deltaPoints: -200,
        reason: 'Points correction',
        description: 'Correcting an error'
      }

      const mockResponse: ManualAdjustResponse = {
        entry: {
          id: 'entry-124',
          userId: 'user-123',
          createdById: 'admin-456',
          redemptionId: null,
          importBatchId: null,
          type: 'ADJUSTMENT',
          points: -200,
          description: 'Correcting an error',
          metadata: { reason: 'Points correction' },
          createdAt: '2024-01-01T00:00:00Z'
        },
        balance: 4800
      }

      vi.mocked(apiRequest).mockResolvedValueOnce(mockResponse)

      const result = await manualAdjustPoints(payload)

      expect(result.entry.points).toBe(-200)
      expect(result.balance).toBe(4800)
    })
  })
})
