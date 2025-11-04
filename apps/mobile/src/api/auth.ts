import apiClient from './client';
import { LoginResponse, RegisterRequest, User } from '@/types';

export const authApi = {
  /**
   * Login with email and password
   */
  async login(email: string, password: string): Promise<LoginResponse> {
    const response = await apiClient.post<LoginResponse>('/api/auth/login', {
      email,
      password,
    });
    return response.data;
  },

  /**
   * Register a new member user
   */
  async register(data: RegisterRequest): Promise<LoginResponse> {
    const response = await apiClient.post<LoginResponse>('/api/auth/register', data);
    return response.data;
  },

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken: string): Promise<LoginResponse> {
    const response = await apiClient.post<LoginResponse>('/api/auth/refresh', {
      refreshToken,
    });
    return response.data;
  },

  /**
   * Logout and revoke refresh token
   */
  async logout(refreshToken: string): Promise<void> {
    await apiClient.post('/api/auth/logout', {
      refreshToken,
    });
  },
};
