export type UserRole = "ADMIN" | "MEMBER" | "PARTNER";
export type UserStatus = "ACTIVE" | "INACTIVE" | "INVITED" | "SUSPENDED";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
  expiresIn: number;
  refreshTokenExpiresIn: number;
}

export interface LoginResponse {
  sessionId: string;
  tokens: AuthTokens;
  user: AuthUser;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterAdminPayload {
  name: string;
  email: string;
  cpf: string;
  password: string;
  phone?: string;
  address?: string;
}

export interface RegisterAdminResponse {
  id: string;
  name: string;
  email: string;
  cpf: string;
  role: "ADMIN";
  status: "ACTIVE";
  createdAt: string;
  updatedAt: string;
}

export interface RefreshResponse {
  sessionId: string;
  tokens: AuthTokens;
  user: AuthUser;
}

// Backend returns 204 No Content on successful logout
// No response body is returned
export interface LogoutResponse {
  // Empty - backend returns 204 with no body
}

export interface SessionTokensMeta {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: number;
  refreshTokenExpiresAt: number;
  sessionId: string;
}

export interface AuthSession {
  user: AuthUser;
  tokens: SessionTokensMeta;
}
