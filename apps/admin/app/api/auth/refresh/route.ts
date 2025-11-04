import { NextResponse } from "next/server";
import { getSessionFromCookies, setSessionCookie } from "@/lib/auth/session";

// POST /api/auth/refresh - Refresh access token using refresh token
export async function POST() {
  try {
    const session = await getSessionFromCookies();

    if (!session || !session.tokens.refreshToken) {
      return NextResponse.json(
        { error: "No refresh token available" },
        { status: 401 }
      );
    }

    // Call backend refresh endpoint
    const backendURL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3000";
    const refreshResponse = await fetch(`${backendURL}/api/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        refreshToken: session.tokens.refreshToken,
      }),
    });

    if (!refreshResponse.ok) {
      return NextResponse.json(
        { error: "Token refresh failed" },
        { status: refreshResponse.status }
      );
    }

    const newTokens = await refreshResponse.json();

    // Update session with new tokens
    const updatedSession = {
      ...session,
      tokens: {
        accessToken: newTokens.accessToken,
        refreshToken: newTokens.refreshToken || session.tokens.refreshToken,
        accessTokenExpiresAt: newTokens.accessTokenExpiresAt,
        refreshTokenExpiresAt: newTokens.refreshTokenExpiresAt || session.tokens.refreshTokenExpiresAt,
      },
    };

    await setSessionCookie(updatedSession);

    return NextResponse.json({
      accessToken: newTokens.accessToken,
      accessTokenExpiresAt: newTokens.accessTokenExpiresAt,
    });
  } catch (error) {
    console.error("Refresh token error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
