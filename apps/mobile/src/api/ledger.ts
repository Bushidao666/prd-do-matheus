import apiClient from './client';
import { BalanceResponse, LedgerEntry, CursorPaginatedResponse } from '@/types';

export interface GetLedgerParams {
  cursor?: string;
  limit?: number;
  order?: 'asc' | 'desc';
}

export const ledgerApi = {
  /**
   * Get user balance
   */
  async getBalance(userId: string): Promise<number> {
    const response = await apiClient.get<BalanceResponse>(`/api/users/${userId}/balance`);
    return response.data.balance;
  },

  /**
   * Get user ledger entries (transaction history)
   */
  async getLedger(
    userId: string,
    params: GetLedgerParams = {}
  ): Promise<CursorPaginatedResponse<LedgerEntry>> {
    const queryParams = new URLSearchParams();

    if (params.cursor) queryParams.append('cursor', params.cursor);
    if (params.limit) queryParams.append('limit', params.limit.toString());
    if (params.order) queryParams.append('order', params.order);

    const response = await apiClient.get<CursorPaginatedResponse<LedgerEntry>>(
      `/api/users/${userId}/ledger?${queryParams.toString()}`
    );
    return response.data;
  },

  /**
   * Get recent transactions (last 5)
   */
  async getRecentTransactions(userId: string): Promise<LedgerEntry[]> {
    const response = await ledgerApi.getLedger(userId, {
      limit: 5,
      order: 'desc',
    });
    return response.entries || [];
  },
};
