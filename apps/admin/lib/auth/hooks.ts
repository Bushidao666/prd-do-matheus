"use client";

import { useState } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { authClient, AuthClient } from "./api";
import { toast } from "sonner";

export function useLogin() {
  const [isLoading, setIsLoading] = useState(false);
  const { refreshUser } = useAuth();

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    let loginResponse = null;

    try {
      // Step 1: Login to backend
      loginResponse = await authClient.login({ email, password });

      // Step 2: Store session in cookie via API route with retry
      let sessionStored = false;
      let retries = 3;

      while (!sessionStored && retries > 0) {
        try {
          const storeResponse = await fetch("/api/session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(loginResponse)
          });

          if (storeResponse.ok) {
            sessionStored = true;
          } else {
            retries--;
            if (retries > 0) {
              // Wait before retry (exponential backoff)
              await new Promise((resolve) => setTimeout(resolve, 500 * (4 - retries)));
            }
          }
        } catch (storeError) {
          console.error("Session store attempt failed:", storeError);
          retries--;
          if (retries > 0) {
            await new Promise((resolve) => setTimeout(resolve, 500 * (4 - retries)));
          }
        }
      }

      if (!sessionStored) {
        // Session store failed after retries, logout backend to clean up
        try {
          const authClientWithTokens = new AuthClient({
            accessToken: loginResponse.tokens.accessToken,
            refreshToken: loginResponse.tokens.refreshToken
          });
          await authClientWithTokens.logout();
        } catch (logoutError) {
          console.error("Cleanup logout failed:", logoutError);
        }
        throw new Error("Failed to store session after login. Please try again.");
      }

      // Step 3: Refresh user context
      await refreshUser();
      return loginResponse;
    } catch (error: any) {
      console.error("Login error:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  return { login, isLoading };
}

export function useLogout() {
  const [isLoading, setIsLoading] = useState(false);
  const { logout: logoutContext } = useAuth();

  const logout = async () => {
    setIsLoading(true);
    try {
      await logoutContext();
      toast.success("Logout realizado com sucesso");
    } catch (error) {
      console.error("Logout error:", error);
      toast.error("Erro ao fazer logout");
    } finally {
      setIsLoading(false);
    }
  };

  return { logout, isLoading };
}

export function useRequireAuth() {
  const { user, isLoading } = useAuth();

  return {
    user,
    isLoading,
    isAuthenticated: !!user
  };
}

export function useRequireRole(allowedRoles: string[]) {
  const { user, isLoading } = useAuth();

  const hasRole = user ? allowedRoles.includes(user.role) : false;

  return {
    user,
    isLoading,
    hasRole,
    isAuthenticated: !!user
  };
}
