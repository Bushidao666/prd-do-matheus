"use client";

import { createContext, PropsWithChildren, useContext, useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import type { AuthUser } from "@/lib/auth/types";

type AuthContextValue = {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const fetchUser = useCallback(async () => {
    try {
      const response = await fetch("/api/session");
      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error("Failed to fetch user:", error);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      // Get current session to extract tokens for backend logout
      const sessionResponse = await fetch("/api/session");

      // If user is authenticated, revoke tokens on backend
      if (sessionResponse.ok) {
        const sessionData = await sessionResponse.json();
        if (sessionData.user) {
          // Get tokens from session cookie for backend logout
          const logoutResponse = await fetch("/api/auth/logout", {
            method: "POST",
            headers: { "Content-Type": "application/json" }
          });

          if (!logoutResponse.ok) {
            console.warn("Backend logout failed, but continuing with local logout");
          }
        }
      }

      // Clear local session cookie
      await fetch("/api/session", { method: "DELETE" });
      setUser(null);
      router.push("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);
      // Even if backend logout fails, clear local session
      await fetch("/api/session", { method: "DELETE" });
      setUser(null);
      router.push("/login");
    }
  }, [router]);

  const refreshUser = useCallback(async () => {
    await fetchUser();
  }, [fetchUser]);

  // Fetch user on mount only
  // FIX: Initial fetch should happen regardless of user/isLoading state
  // because on first mount, user=null and isLoading=true
  useEffect(() => {
    fetchUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty deps - only run on mount

  const value: AuthContextValue = {
    user,
    isLoading,
    isAuthenticated: !!user,
    logout,
    refreshUser
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return ctx;
}
