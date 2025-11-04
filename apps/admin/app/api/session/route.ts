import { NextRequest, NextResponse } from "next/server";
import {
  createSessionFromLogin,
  setSessionCookie,
  clearSessionCookie,
  getSessionFromCookies
} from "@/lib/auth/session";
import type { LoginResponse } from "@/lib/auth/types";

// POST /api/session - Store session after login
export async function POST(request: NextRequest) {
  try {
    const loginResponse: LoginResponse = await request.json();
    const session = createSessionFromLogin(loginResponse);
    await setSessionCookie(session);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to store session:", error);
    return NextResponse.json({ error: "Failed to store session" }, { status: 500 });
  }
}

// GET /api/session - Get current session
// FIX: Clear invalid cookie to prevent redirect loops
export async function GET() {
  const session = await getSessionFromCookies();

  if (!session) {
    await clearSessionCookie();
    return NextResponse.json({ user: null }, { status: 401 });
  }

  return NextResponse.json({
    user: session.user,
    tokens: session.tokens
  });
}

// DELETE /api/session - Clear session (logout)
export async function DELETE() {
  await clearSessionCookie();
  return NextResponse.json({ success: true });
}
