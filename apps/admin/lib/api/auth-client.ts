/**
 * Authenticated API Client with automatic token refresh
 *
 * This client automatically:
 * - Checks if access token is expired before requests
 * - Refreshes token if expired using refresh token
 * - Retries failed 401 requests after refresh
 * - Updates session cookie with new tokens
 */

import { ApiClient, ApiError, type RequestOptions } from "./client";
import type { AuthSession, RefreshResponse } from "@/lib/auth/types";

export class AuthenticatedApiClient extends ApiClient {
  private authIsRefreshing = false;
  private authRefreshPromise: Promise<void> | null = null;

  /**
   * Makes an authenticated request with automatic token refresh
   */
  public async authenticatedRequest<T>(
    path: string,
    options?: RequestOptions
  ): Promise<T> {
    // Skip auth endpoints
    if (options?.skipAuth) {
      return this.request<T>(path, options);
    }

    // Get current session
    const session = await this.getCurrentSession();

    if (!session) {
      throw new ApiError(401, { message: "Not authenticated" });
    }

    // Check if access token is expired
    const now = Date.now();
    const isExpired = session.tokens.accessTokenExpiresAt <= now;

    // Refresh if expired
    if (isExpired) {
      await this.ensureTokenRefresh(session);
      // Get updated session after refresh
      const refreshedSession = await this.getCurrentSession();
      if (!refreshedSession) {
        throw new ApiError(401, { message: "Session refresh failed" });
      }
      return this.requestWithToken<T>(path, refreshedSession.tokens.accessToken, options);
    }

    // Try request with current token
    try {
      return await this.requestWithToken<T>(path, session.tokens.accessToken, options);
    } catch (error) {
      // If 401, try refreshing once
      if (error instanceof ApiError && error.status === 401) {
        await this.ensureTokenRefresh(session);
        const refreshedSession = await this.getCurrentSession();
        if (!refreshedSession) {
          throw error;
        }
        return this.requestWithToken<T>(path, refreshedSession.tokens.accessToken, options);
      }
      throw error;
    }
  }

  /**
   * Make request with bearer token
   */
  private async requestWithToken<T>(
    path: string,
    accessToken: string,
    options?: RequestOptions
  ): Promise<T> {
    return this.request<T>(path, {
      ...options,
      bearerToken: accessToken
    });
  }

  /**
   * Ensure token refresh happens only once for concurrent requests
   */
  private async ensureTokenRefresh(session: AuthSession): Promise<void> {
    if (this.authIsRefreshing && this.authRefreshPromise) {
      // Wait for ongoing refresh
      return this.authRefreshPromise;
    }

    this.authIsRefreshing = true;
    this.authRefreshPromise = this.executeTokenRefresh(session);

    try {
      await this.authRefreshPromise;
    } finally {
      this.authIsRefreshing = false;
      this.authRefreshPromise = null;
    }
  }

  /**
   * Execute actual token refresh with provided session
   */
  private async executeTokenRefresh(session: AuthSession): Promise<void> {
    try {
      // Call backend refresh endpoint
      const refreshResponse = await this.request<RefreshResponse>("/api/auth/refresh", {
        method: "POST",
        body: {
          refreshToken: session.tokens.refreshToken
        },
        skipAuth: true
      });

      // Update session cookie with new tokens
      await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(refreshResponse)
      });
    } catch (error) {
      console.error("Token refresh failed:", error);
      // Clear session and redirect to login
      await fetch("/api/session", { method: "DELETE" });
      window.location.href = "/login";
      throw error;
    }
  }

  /**
   * Get current session from cookie
   */
  private async getCurrentSession(): Promise<AuthSession | null> {
    try {
      const response = await fetch("/api/session");
      if (!response.ok) {
        return null;
      }

      const data = await response.json();

      // Fetch full session details (with tokens) server-side
      // This is a workaround since we can't access encrypted cookie from client
      const sessionResponse = await fetch("/api/session/tokens");
      if (!sessionResponse.ok) {
        return null;
      }

      return sessionResponse.json();
    } catch (error) {
      console.error("Failed to get session:", error);
      return null;
    }
  }
}

export const authApiClient = new AuthenticatedApiClient();
