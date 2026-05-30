import { NextResponse } from "next/server";

import { getProjectByToken, NotionConfigError } from "@/lib/notion";
import { isValidToken } from "@/lib/token";
import type { ApiResponse } from "@/types";

/**
 * GET /api/client/[token]
 *
 * The single backend entry point for client data. The browser polls this every
 * ~30s. All Notion access happens here on the server — the API key never leaves
 * the backend.
 *
 * `force-dynamic` + `revalidate = 0` guarantee fresh data on every request so
 * the auto-refresh actually reflects live Notion changes.
 */
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
): Promise<NextResponse<ApiResponse>> {
  // In Next.js 15 route params are async and must be awaited.
  const { token } = await params;

  // 1) Reject malformed tokens before touching Notion.
  if (!isValidToken(token)) {
    return NextResponse.json<ApiResponse>(
      { ok: false, code: "INVALID_TOKEN", error: "The provided access token is not valid." },
      { status: 400 },
    );
  }

  try {
    // 2) Resolve the token to exactly one project (or nothing).
    const resolved = await getProjectByToken(token);

    if (!resolved) {
      return NextResponse.json<ApiResponse>(
        { ok: false, code: "NOT_FOUND", error: "No project is associated with this link." },
        { status: 404 },
      );
    }

    // 3) Return the normalized project. `no-store` prevents any shared caching
    //    of one client's data.
    return NextResponse.json<ApiResponse>(
      {
        ok: true,
        data: resolved.project,
        source: resolved.source,
        fetchedAt: new Date().toISOString(),
      },
      { status: 200, headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  } catch (error) {
    if (error instanceof NotionConfigError) {
      console.error("[api/client] configuration error:", error.message);
      return NextResponse.json<ApiResponse>(
        { ok: false, code: "CONFIG_ERROR", error: "The dashboard is not configured correctly." },
        { status: 500 },
      );
    }

    console.error("[api/client] upstream error:", error);
    return NextResponse.json<ApiResponse>(
      { ok: false, code: "UPSTREAM_ERROR", error: "Failed to load project data. Please try again." },
      { status: 502 },
    );
  }
}
