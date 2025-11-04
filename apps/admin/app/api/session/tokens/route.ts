import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth/session";

/**
 * GET /api/session/tokens
 *
 * Returns full session with tokens (for internal use by auth client)
 * This endpoint is needed because we cannot decrypt iron-session from client-side
 */
export async function GET() {
  const session = await getSessionFromCookies();

  if (!session) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  // Return full session including tokens
  return NextResponse.json(session);
}
