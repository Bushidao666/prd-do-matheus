import apiClient from './client';
import {
  Redemption,
  CreateRedemptionRequest,
  CreateRedemptionResponse,
  PaginatedResponse,
} from '@/types';

export interface GetRedemptionsParams {
  status?: 'REQUESTED' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'DISPATCHED';
  search?: string;
  page?: number;
  pageSize?: number;
}

export const redemptionsApi = {
  /**
   * Create a new redemption
   */
  async createRedemption(data: CreateRedemptionRequest): Promise<CreateRedemptionResponse> {
    const response = await apiClient.post<CreateRedemptionResponse>('/api/redemptions', data);
    return response.data;
  },

  /**
   * Get user's redemptions
   */
  async getMyRedemptions(params: GetRedemptionsParams = {}): Promise<PaginatedResponse<Redemption>> {
    const queryParams = new URLSearchParams();

    if (params.status) queryParams.append('status', params.status);
    if (params.search) queryParams.append('search', params.search);
    if (params.page) queryParams.append('page', params.page.toString());
    if (params.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const response = await apiClient.get<PaginatedResponse<Redemption>>(
      `/api/redemptions/me?${queryParams.toString()}`
    );
    return response.data;
  },

  /**
   * Get redemption by ID
   */
  async getRedemption(redemptionId: string): Promise<Redemption> {
    const response = await apiClient.get<Redemption>(`/api/redemptions/${redemptionId}`);
    return response.data;
  },
};
