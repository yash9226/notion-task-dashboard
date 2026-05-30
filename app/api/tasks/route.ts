import { NextResponse } from "next/server";

import { getTasks, mapNotionError } from "@/lib/notion-tasks";
import type { TasksApiResponse } from "@/types/tasks";

/**
 * GET /api/tasks
 *
 * Returns every task in the Task Allocator database (normalized) plus the data
 * source. The browser polls this every ~30s for near-real-time updates.
 *
 * All Notion access happens server-side here — the API key never reaches the
 * client. Data is cached for a short TTL inside `getTasks()` to stay within
 * Notion's rate limits; the route itself is dynamic so each poll gets the
 * freshest cached value with no stale CDN copy.
 */
export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse<TasksApiResponse>> {
  try {
    const { tasks, source, statusOptions, priorityOptions } = await getTasks();
    return NextResponse.json<TasksApiResponse>(
      {
        ok: true,
        tasks,
        source,
        statusOptions,
        priorityOptions,
        fetchedAt: new Date().toISOString(),
      },
      { status: 200, headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  } catch (error) {
    const mapped = mapNotionError(error);
    console.error(`[api/tasks] ${mapped.code}:`, error);
    return NextResponse.json<TasksApiResponse>(
      { ok: false, code: mapped.code, error: mapped.message },
      { status: mapped.status },
    );
  }
}
