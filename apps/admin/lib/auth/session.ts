import { cookies } from "next/headers";
import { sealData, unsealData } from "iron-session";
import type { AuthSession, LoginResponse, RefreshResponse } from "@/lib/auth/types";

const SESSION_COOKIE_NAME = "foundation.admin.session";
const SECURE = process.env.NODE_ENV === "production";

// Iron session password - MUST be at least 32 characters
const SESSION_PASSWORD = process.env.SESSION_SECRET || process.env.JWT_SECRET;

if (!SESSION_PASSWORD || SESSION_PASSWORD.length < 32) {
  throw new Error(
    "SESSION_SECRET or JWT_SECRET must be set and at least 32 characters long for secure cookie encryption"
  );
}

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: SECURE,
  path: "/"
};

// TTL for iron-session seal (7 days in seconds)
const SEAL_TTL = 7 * 24 * 60 * 60;

async function encode(session: AuthSession): Promise<string> {
  // Encrypt session data using iron-session
  // SESSION_PASSWORD is guaranteed to be string due to check above
  return await sealData(session, {
    password: SESSION_PASSWORD!,
    ttl: SEAL_TTL
  });
}

async function decode(value: string): Promise<AuthSession | null> {
  try {
    // Decrypt session data using iron-session
    // SESSION_PASSWORD is guaranteed to be string due to check above
    const session = await unsealData<AuthSession>(value, {
      password: SESSION_PASSWORD!,
      ttl: SEAL_TTL
    });
    return session;
  } catch (error) {
    console.warn("Failed to decode auth session:", error);
    return null;
  }
}

export function createSessionFromLogin(payload: LoginResponse): AuthSession {
  const now = Date.now();
  const accessTokenExpiresAt = now + payload.tokens.expiresIn * 1000;
  const refreshTokenExpiresAt = now + payload.tokens.refreshTokenExpiresIn * 1000;

  return {
    user: payload.user,
    tokens: {
      accessToken: payload.tokens.accessToken,
      refreshToken: payload.tokens.refreshToken,
      accessTokenExpiresAt,
      refreshTokenExpiresAt,
      sessionId: payload.sessionId
    }
  };
}

export function updateSessionFromRefresh(previous: AuthSession, payload: RefreshResponse): AuthSession {
  const now = Date.now();
  const accessTokenExpiresAt = now + payload.tokens.expiresIn * 1000;
  const refreshTokenExpiresAt = now + payload.tokens.refreshTokenExpiresIn * 1000;

  return {
    user: payload.user,
    tokens: {
      accessToken: payload.tokens.accessToken,
      refreshToken: payload.tokens.refreshToken,
      accessTokenExpiresAt,
      refreshTokenExpiresAt,
      sessionId: payload.sessionId ?? previous.tokens.sessionId
    }
  };
}

export async function getSessionFromCookies(): Promise<AuthSession | null> {
  const store = cookies();
  const value = store.get(SESSION_COOKIE_NAME)?.value;
  if (!value) {
    return null;
  }

  const session = await decode(value);

  if (!session) {
    return null;
  }

  // Check if refresh token is expired
  if (session.tokens.refreshTokenExpiresAt <= Date.now()) {
    await clearSessionCookie();
    return null;
  }

  return session;
}

export async function setSessionCookie(session: AuthSession): Promise<void> {
  const store = cookies();
  const encrypted = await encode(session);
  store.set(SESSION_COOKIE_NAME, encrypted, {
    ...COOKIE_OPTIONS,
    expires: new Date(session.tokens.refreshTokenExpiresAt)
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = cookies();
  store.delete(SESSION_COOKIE_NAME);
}

export function isAccessTokenExpired(session: AuthSession | null): boolean {
  if (!session) {
    return true;
  }
  return session.tokens.accessTokenExpiresAt <= Date.now();
}

export async function getAccessToken(): Promise<string | null> {
  const session = await getSessionFromCookies();
  if (!session) {
    return null;
  }
  return session.tokens.accessToken;
}
