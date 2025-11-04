import { NextResponse } from "next/server";
import { getSessionFromCookies, clearSessionCookie } from "@/lib/auth/session";
import { AuthClient } from "@/lib/auth/api";

// POST /api/auth/logout - Logout and revoke tokens on backend
export async function POST() {
  try {
    const session = await getSessionFromCookies();

    if (!session) {
      // No session, just return success
      return NextResponse.json({ success: true });
    }

    // Create AuthClient with tokens to call backend logout
    const authClient = new AuthClient({
      accessToken: session.tokens.accessToken,
      refreshToken: session.tokens.refreshToken
    });

    try {
      // Revoke tokens on backend
      await authClient.logout();
    } catch (backendError) {
      console.error("Backend logout failed:", backendError);
      // Continue with local logout even if backend fails
    }

    // Clear local session cookie
    await clearSessionCookie();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Logout error:", error);
    // Clear cookie even on error
    await clearSessionCookie();
    return NextResponse.json({ success: true });
  }
}
