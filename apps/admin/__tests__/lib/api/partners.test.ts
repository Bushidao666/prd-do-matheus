import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  fetchPartners,
  fetchPartner,
  createPartner,
  updatePartner,
  deletePartner
} from '@/lib/api/partners'
import type { PartnersListResponse, Partner, CreatePartnerPayload, UpdatePartnerPayload } from '@/lib/api/partners'

// Mock the apiRequest function
vi.mock('@/lib/api/client', () => ({
  apiRequest: vi.fn()
}))

import { apiRequest } from '@/lib/api/client'

describe('Partners API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('fetchPartners', () => {
    it('calls endpoint with correct parameters when no filters are provided', async () => {
      const mockResponse: PartnersListResponse = {
        data: [],
        meta: {
          total: 0,
          page: 1,
          pageSize: 20,
          totalPages: 0
        }
      }

      vi.mocked(apiRequest).mockResolvedValue(mockResponse)

      const result = await fetchPartners()

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/partners',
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
      const mockResponse: PartnersListResponse = {
        data: [
          {
            id: 'partner-1',
            name: 'Test Partner',
            tradeName: 'Test Trade Name',
            description: 'A test partner',
            responsibleName: 'John Responsible',
            email: 'partner@example.com',
            phone: '+55 11 99999-9999',
            whatsapp: '+55 11 88888-8888',
            address: '123 Partner St',
            logoUrl: 'https://example.com/logo.png',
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
        status: 'ACTIVE' as const,
        search: 'Test',
        page: 1,
        pageSize: 20
      }

      const result = await fetchPartners(filters)

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/partners',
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

  describe('fetchPartner', () => {
    it('fetches partner by ID and returns correct partner', async () => {
      const mockPartner: Partner = {
        id: 'partner-123',
        name: 'Acme Corp',
        tradeName: 'Acme Trading',
        description: 'Leading provider of quality products',
        responsibleName: 'Jane Responsible',
        email: 'acme@example.com',
        phone: '+55 11 99999-9999',
        whatsapp: '+55 11 88888-8888',
        address: '123 Business Ave',
        logoUrl: 'https://example.com/acme-logo.png',
        status: 'ACTIVE',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      }

      vi.mocked(apiRequest).mockResolvedValue(mockPartner)

      const result = await fetchPartner('partner-123')

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/partners/partner-123',
        expect.any(Object),
        {
          method: 'GET',
          cache: 'no-store'
        }
      )
      expect(result).toEqual(mockPartner)
    })
  })

  describe('createPartner', () => {
    it('sends correct data when creating a partner', async () => {
      const payload: CreatePartnerPayload = {
        id: 'new-partner-456',
        name: 'New Partner Inc',
        tradeName: 'New Partner Trading',
        description: 'A new partner in the system',
        responsibleName: 'Bob Manager',
        email: 'newpartner@example.com',
        phone: '+55 11 77777-7777',
        whatsapp: '+55 11 66666-6666',
        address: '789 New St',
        logoUrl: 'https://example.com/new-logo.png',
        status: 'ACTIVE'
      }

      const mockPartner: Partner = {
        id: payload.id,
        name: payload.name,
        tradeName: payload.tradeName,
        description: payload.description,
        responsibleName: payload.responsibleName,
        email: payload.email,
        phone: payload.phone,
        whatsapp: payload.whatsapp,
        address: payload.address,
        logoUrl: payload.logoUrl,
        status: payload.status,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z'
      }

      vi.mocked(apiRequest).mockResolvedValue(mockPartner)

      const result = await createPartner(payload)

      expect(apiRequest).toHaveBeenCalledWith(
        '/api/partners',
        expect.any(Object),
        {
          method: 'POST',
          body: payload
        }
      )
      expect(result).toEqual(mockPartner)
    })
  })

  describe('updatePartner', () => {
    it('calls PATCH with correct ID and payload', async () => {
      const partnerId = 'partner-update-789'
      const payload: UpdatePartnerPayload = {
        name: 'Updated Partner Name',
        status: 'INACTIVE'
      }

      const mockPartner: Partner = {
        id: partnerId,
        name: 'Updated Partner Name',
        tradeName: 'Original Trade Name',
        description: 'Original description',
        responsibleName: 'Original Responsible',
        email: 'partner@example.com',
        phone: null,
        whatsapp: null,
        address: null,
        logoUrl: null,
        status: 'INACTIVE',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-02T00:00:00Z'
      }

      vi.mocked(apiRequest).mockResolvedValue(mockPartner)

      const result = await updatePartner(partnerId, payload)

      expect(apiRequest).toHaveBeenCalledWith(
        `/api/partners/${partnerId}`,
        expect.any(Object),
        {
          method: 'PATCH',
          body: payload
        }
      )
      expect(result).toEqual(mockPartner)
    })
  })

  describe('deletePartner', () => {
    it('calls DELETE with correct ID', async () => {
      const partnerId = 'partner-delete-123'

      vi.mocked(apiRequest).mockResolvedValue(undefined)

      const result = await deletePartner(partnerId)

      expect(apiRequest).toHaveBeenCalledWith(
        `/api/partners/${partnerId}`,
        expect.any(Object),
        {
          method: 'DELETE'
        }
      )
      expect(result).toBeUndefined()
    })
  })
})
