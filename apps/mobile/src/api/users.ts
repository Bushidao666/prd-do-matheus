import apiClient from './client';
import { User, UpdateUserRequest } from '@/types';

export const usersApi = {
  /**
   * Get user by ID
   */
  async getUser(userId: string): Promise<User> {
    const response = await apiClient.get<User>(`/api/users/${userId}`);
    return response.data;
  },

  /**
   * Update user profile
   */
  async updateUser(userId: string, data: UpdateUserRequest): Promise<User> {
    const response = await apiClient.patch<User>(`/api/users/${userId}`, data);
    return response.data;
  },

  /**
   * Change user password
   */
  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<User> {
    // Since the API uses passwordHash, we need to hash the password on the backend
    // For now, we'll send the plain password and let the backend hash it
    const response = await apiClient.patch<User>(`/api/users/${userId}`, {
      currentPassword,
      newPassword,
    });
    return response.data;
  },
};
