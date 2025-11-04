import { apiClient } from "@/lib/api/client";
import type {
  LoginPayload,
  LoginResponse,
  LogoutResponse,
  RefreshResponse,
  RegisterAdminPayload,
  RegisterAdminResponse
} from "@/lib/auth/types";

export interface AuthClientOptions {
  accessToken?: string;
  refreshToken?: string;
}

export class AuthClient {
  private readonly accessToken?: string;
  private readonly refreshToken?: string;

  constructor(options?: AuthClientOptions) {
    this.accessToken = options?.accessToken;
    this.refreshToken = options?.refreshToken;
  }

  public async login(payload: LoginPayload): Promise<LoginResponse> {
    return apiClient.request<LoginResponse>("/api/auth/login", {
      method: "POST",
      body: payload,
      skipAuth: true
    });
  }

  public async registerAdmin(payload: RegisterAdminPayload): Promise<RegisterAdminResponse> {
    return apiClient.request<RegisterAdminResponse>("/api/auth/register/admin", {
      method: "POST",
      body: payload,
      bearerToken: this.ensureAccessToken()
    });
  }

  public async refresh(): Promise<RefreshResponse> {
    return apiClient.request<RefreshResponse>("/api/auth/refresh", {
      method: "POST",
      body: {
        refreshToken: this.ensureRefreshToken()
      },
      skipAuth: true
    });
  }

  public async logout(): Promise<LogoutResponse> {
    return apiClient.request<LogoutResponse>("/api/auth/logout", {
      method: "POST",
      body: {
        refreshToken: this.ensureRefreshToken()
      },
      bearerToken: this.ensureAccessToken()
    });
  }

  private ensureAccessToken(): string {
    if (!this.accessToken) {
      throw new Error("Access token is required for this operation.");
    }
    return this.accessToken;
  }

  private ensureRefreshToken(): string {
    if (!this.refreshToken) {
      throw new Error("Refresh token is required for this operation.");
    }
    return this.refreshToken;
  }
}

export const authClient = new AuthClient();
