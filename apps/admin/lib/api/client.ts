import type { AuthTokens } from "@/lib/auth/types";
import type { ZodSchema } from "zod";
import type { ZodTypeAny } from "zod";

export interface ApiErrorPayload {
  code?: string;
  message: string;
  details?: unknown;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code?: string;
  public readonly details?: unknown;

  constructor(status: number, payload: ApiErrorPayload, message?: string) {
    super(message ?? payload.message ?? "Unexpected API error");
    this.name = "ApiError";
    this.status = status;
    this.code = payload.code;
    this.details = payload.details;
  }
}

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  bearerToken?: string;
  skipAuth?: boolean;
  query?: Record<string, unknown>;
}

export interface ApiRequestOptions extends RequestOptions {
  query?: Record<string, unknown>;
}

export interface ApiClientConfig {
  baseURL?: string;
}

// FIX: Validate and provide fallback for API base URL
function getDefaultBaseURL(): string {
  const envBaseURL = process.env.NEXT_PUBLIC_API_BASE_URL ?? process.env.API_BASE_URL;

  if (envBaseURL) {
    return envBaseURL;
  }

  // Fallback for development
  if (process.env.NODE_ENV === 'development') {
    console.warn(
      'NEXT_PUBLIC_API_BASE_URL not configured, falling back to http://localhost:3001'
    );
    return 'http://localhost:3001';
  }

  // Production must have explicit configuration
  throw new Error(
    'NEXT_PUBLIC_API_BASE_URL must be configured in production environment. ' +
    'Add it to your .env file or environment variables.'
  );
}

const DEFAULT_BASE_URL = getDefaultBaseURL();

export class ApiClient {
  private readonly baseURL: string;
  private isRefreshing: boolean = false;
  private refreshPromise: Promise<void> | null = null;

  constructor(config?: ApiClientConfig) {
    this.baseURL = (config?.baseURL ?? DEFAULT_BASE_URL).replace(/\/$/, "");
  }

  public async request<T>(path: string, options?: RequestOptions): Promise<T> {
    // Try request, if 401 and not skipAuth, attempt refresh and retry
    try {
      return await this.executeRequest<T>(path, options);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401 && !options?.skipAuth) {
        // Don't retry auth endpoints to prevent infinite loops
        if (path.includes('/auth/login') || path.includes('/auth/refresh') || path.includes('/auth/logout')) {
          throw error;
        }

        // Attempt token refresh and retry
        try {
          await this.refreshTokens();
          // Retry the request after refresh
          return await this.executeRequest<T>(path, options);
        } catch (refreshError) {
          // Refresh failed, redirect to login
          if (typeof window !== 'undefined') {
            window.location.href = '/login';
          }
          throw error; // Re-throw original 401
        }
      }
      throw error;
    }
  }

  private async executeRequest<T>(path: string, options?: RequestOptions): Promise<T> {
    const {
      query,
      bearerToken,
      skipAuth,
      body,
      headers: initHeaders,
      ...requestInit
    } = options ?? {};

    const url = this.composeUrl(path, query);
    const headers = new Headers(initHeaders);

    // If auth is required and no token provided, fetch from session
    if (!skipAuth) {
      const token = bearerToken || (typeof window !== 'undefined' ? await this.getAccessTokenFromSession() : undefined);
      if (token) {
        console.log('[executeRequest] Adding Authorization header for:', url.substring(0, 80));
        headers.set("Authorization", `Bearer ${token}`);
      } else {
        console.warn('[executeRequest] No token available for:', url.substring(0, 80));
      }
    }

    if (body !== undefined && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    const response = await fetch(url, {
      ...requestInit,
      headers,
      body: this.serializeBody(body)
    });

    if (!response.ok) {
      const payload = await this.safeParse<ApiErrorPayload>(response);
      throw new ApiError(response.status, payload ?? { message: response.statusText }, payload?.message);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const data = await this.safeParse<T>(response);

    if (data === null) {
      throw new ApiError(response.status, { message: "Empty response" });
    }

    return data;
  }

  private async refreshTokens(): Promise<void> {
    // Prevent multiple simultaneous refresh calls
    if (this.isRefreshing && this.refreshPromise) {
      return this.refreshPromise;
    }

    this.isRefreshing = true;
    this.refreshPromise = this.performRefresh();

    try {
      await this.refreshPromise;
    } finally {
      this.isRefreshing = false;
      this.refreshPromise = null;
    }
  }

  private async getAccessTokenFromSession(): Promise<string | undefined> {
    try {
      const sessionResponse = await fetch('/api/session');
      if (!sessionResponse.ok) {
        console.warn('[getAccessTokenFromSession] Session response not OK:', sessionResponse.status);
        return undefined;
      }

      const sessionData = await sessionResponse.json();
      const token = sessionData.tokens?.accessToken;
      console.log('[getAccessTokenFromSession] Token found:', token ? 'YES' : 'NO', 'User:', sessionData.user?.email);
      return token;
    } catch (error) {
      console.warn('Failed to get access token from session:', error);
      return undefined;
    }
  }

  protected async performRefresh(): Promise<void> {
    // Get current session from cookie
    const sessionResponse = await fetch('/api/session');
    if (!sessionResponse.ok) {
      throw new Error('No session available for refresh');
    }

    const sessionData = await sessionResponse.json();
    if (!sessionData.user) {
      throw new Error('No user in session');
    }

    // Call backend refresh endpoint
    // Note: This requires session cookie to have refreshToken
    // The refresh endpoint should be called server-side via API route
    const refreshResponse = await fetch('/api/auth/refresh', {
      method: 'POST',
    });

    if (!refreshResponse.ok) {
      throw new Error('Token refresh failed');
    }

    // Session cookie will be updated by the API route
    // No need to manually update anything
  }

  public async withAuth<T>(path: string, tokens: Pick<AuthTokens, "accessToken">, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, {
      ...options,
      bearerToken: tokens.accessToken
    });
  }

  public async get<T = unknown>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: "GET"
    });
  }

  public async post<T = unknown>(path: string, data?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: "POST",
      body: data
    });
  }

  private composeUrl(path: string, query?: Record<string, unknown>): string {
    if (/^https?:/i.test(path)) {
      return this.appendQuery(path, query);
    }
    const normalized = path.startsWith("/") ? path : `/${path}`;
    const base = `${this.baseURL}${normalized}`;
    return this.appendQuery(base, query);
  }

  private serializeBody(body: unknown): BodyInit | undefined {
    if (body === undefined || body === null) {
      return undefined;
    }

    if (typeof body === "string" || body instanceof FormData || body instanceof URLSearchParams || body instanceof Blob) {
      return body;
    }

    return JSON.stringify(body);
  }

  private async safeParse<T>(response: Response): Promise<T | null> {
    const text = await response.text();
    if (!text) {
      return null;
    }

    try {
      return JSON.parse(text) as T;
    } catch (error) {
      console.warn("Failed to parse API response", error);
      return null;
    }
  }

  private appendQuery(url: string, query?: Record<string, unknown>): string {
    const queryString = this.serializeQuery(query);
    if (!queryString) {
      return url;
    }

    const separator = url.includes("?") ? "&" : "?";
    return `${url}${separator}${queryString}`;
  }

  private serializeQuery(query?: Record<string, unknown>): string {
    if (!query) {
      return "";
    }

    const params = new URLSearchParams();

    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null) {
        continue;
      }

      if (Array.isArray(value)) {
        for (const item of value) {
          if (item === undefined || item === null) {
            continue;
          }
          params.append(key, String(item));
        }
        continue;
      }

      params.append(key, String(value));
    }

    return params.toString();
  }
}

export const apiClient = new ApiClient();

function buildPathWithQuery(path: string, query?: Record<string, unknown>) {
  if (!query || Object.keys(query).length === 0) {
    return path;
  }

  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") {
      continue;
    }

    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item !== undefined && item !== null) {
          params.append(key, String(item));
        }
      });
      continue;
    }

    params.append(key, String(value));
  }

  const queryString = params.toString();

  if (!queryString) {
    return path;
  }

  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}${queryString}`;
}

export async function apiRequest<T>(
  path: string,
  schema: ZodTypeAny,
  options?: ApiRequestOptions
): Promise<T> {
  const { query, ...requestOptions } = options ?? {};
  const requestPath = buildPathWithQuery(path, query);
  const data = await apiClient.request<unknown>(requestPath, requestOptions);
  const parsed = schema.safeParse(data);

  if (!parsed.success) {
    throw new ApiError(500, { message: "Invalid API response", details: parsed.error.flatten() });
  }

  return parsed.data as T;
}
