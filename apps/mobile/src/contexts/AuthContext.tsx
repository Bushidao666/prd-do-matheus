import React, { createContext, useState, useEffect, useContext, ReactNode } from 'react';
import { authApi } from '@/api/auth';
import { usersApi } from '@/api/users';
import { storage } from '@/utils/storage';
import { User, RegisterRequest } from '@/types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Check if user is authenticated on app load
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = await storage.getAuthToken();
      const userId = await storage.getUserId();

      if (token && userId) {
        // Fetch user data
        const userData = await usersApi.getUser(userId);
        setUser(userData);
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      // Clear invalid tokens
      await storage.clearAuthTokens();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const response = await authApi.login(email, password);

      // Save tokens and user ID
      await storage.saveAuthTokens(response.tokens);
      await storage.saveUserId(response.user.id);

      setUser(response.user);
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  };

  const register = async (data: RegisterRequest) => {
    try {
      const response = await authApi.register(data);

      // Save tokens and user ID
      await storage.saveAuthTokens(response.tokens);
      await storage.saveUserId(response.user.id);

      setUser(response.user);
    } catch (error) {
      console.error('Register failed:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      const refreshToken = await storage.getRefreshToken();

      if (refreshToken) {
        await authApi.logout(refreshToken);
      }
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      // Clear tokens and user state regardless of API call result
      await storage.clearAuthTokens();
      setUser(null);
    }
  };

  const refreshUser = async () => {
    try {
      const userId = await storage.getUserId();

      if (!userId) {
        throw new Error('No user ID found');
      }

      const userData = await usersApi.getUser(userId);
      setUser(userData);
    } catch (error) {
      console.error('Refresh user failed:', error);
      throw error;
    }
  };

  const value: AuthContextType = {
    user,
    loading,
    login,
    register,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
}
