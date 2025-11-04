import apiClient from './client';
import { Reward, PaginatedResponse } from '@/types';

export interface GetRewardsParams {
  partnerId?: string;
  category?: string;
  status?: 'ACTIVE' | 'INACTIVE' | 'OUT_OF_STOCK' | 'ARCHIVED';
  search?: string;
  page?: number;
  pageSize?: number;
}

export const rewardsApi = {
  /**
   * Get list of rewards (catalog)
   */
  async getRewards(params: GetRewardsParams = {}): Promise<PaginatedResponse<Reward>> {
    const queryParams = new URLSearchParams();

    // Default to ACTIVE rewards for members
    if (!params.status) {
      queryParams.append('status', 'ACTIVE');
    } else {
      queryParams.append('status', params.status);
    }

    if (params.partnerId) queryParams.append('partnerId', params.partnerId);
    if (params.category) queryParams.append('category', params.category);
    if (params.search) queryParams.append('search', params.search);
    if (params.page) queryParams.append('page', params.page.toString());
    if (params.pageSize) queryParams.append('pageSize', params.pageSize.toString());

    const response = await apiClient.get<PaginatedResponse<Reward>>(
      `/api/rewards?${queryParams.toString()}`
    );
    return response.data;
  },

  /**
   * Get reward by ID
   */
  async getReward(rewardId: string): Promise<Reward> {
    const response = await apiClient.get<Reward>(`/api/rewards/${rewardId}`);
    return response.data;
  },

  /**
   * Search rewards
   */
  async searchRewards(query: string): Promise<Reward[]> {
    const response = await rewardsApi.getRewards({
      search: query,
      status: 'ACTIVE',
    });
    return response.data;
  },

  /**
   * Get rewards by category
   */
  async getRewardsByCategory(category: string): Promise<Reward[]> {
    const response = await rewardsApi.getRewards({
      category,
      status: 'ACTIVE',
    });
    return response.data;
  },

  /**
   * Get rewards by partner
   */
  async getRewardsByPartner(partnerId: string): Promise<Reward[]> {
    const response = await rewardsApi.getRewards({
      partnerId,
      status: 'ACTIVE',
    });
    return response.data;
  },
};
