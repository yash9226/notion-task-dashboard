import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";

import {
  updateNotionTask,
  mapNotionError,
  TaskValidationError,
} from "@/lib/notion-tasks";
import type { TaskUpdateInput, TaskUpdateResponse } from "@/types/tasks";

/**
 * PATCH /api/tasks/[id]
 *
 * Updates a task's status and/or priority in Notion and returns the updated
 * task. All Notion access + validation happens server-side; the API key never
 * reaches the browser.
 *
 * On success we `revalidateTag("tasks")` so the next dashboard poll fetches
 * fresh data (instead of a stale cached copy), keeping every viewer in sync.
 */
export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse<TaskUpdateResponse>> {
  const { id } = await params;

  if (!id || typeof id !== "string") {
    return NextResponse.json<TaskUpdateResponse>(
      { ok: false, code: "INVALID_ID", error: "Missing task id." },
      { status: 400 },
    );
  }

  // Parse + shape-check the body.
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<TaskUpdateResponse>(
      { ok: false, code: "VALIDATION_ERROR", error: "Invalid JSON body." },
      { status: 400 },
    );
  }

  const { status, priority } = (body ?? {}) as Record<string, unknown>;
  if (status !== undefined && typeof status !== "string") {
    return NextResponse.json<TaskUpdateResponse>(
      { ok: false, code: "VALIDATION_ERROR", error: "`status` must be a string." },
      { status: 400 },
    );
  }
  if (priority !== undefined && typeof priority !== "string") {
    return NextResponse.json<TaskUpdateResponse>(
      { ok: false, code: "VALIDATION_ERROR", error: "`priority` must be a string." },
      { status: 400 },
    );
  }

  const updates: TaskUpdateInput = {};
  if (status !== undefined) updates.status = status;
  if (priority !== undefined) updates.priority = priority;

  try {
    const task = await updateNotionTask(id, updates);

    // Bust the cached task list so the next GET /api/tasks is fresh.
    revalidateTag("tasks");

    return NextResponse.json<TaskUpdateResponse>(
      { ok: true, task },
      { status: 200, headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  } catch (error) {
    if (error instanceof TaskValidationError) {
      const isNotFound = /not found/i.test(error.message);
      return NextResponse.json<TaskUpdateResponse>(
        { ok: false, code: isNotFound ? "NOT_FOUND" : "VALIDATION_ERROR", error: error.message },
        { status: isNotFound ? 404 : 400 },
      );
    }
    const mapped = mapNotionError(error);
    console.error(`[api/tasks/${id}] ${mapped.code}:`, error);
    return NextResponse.json<TaskUpdateResponse>(
      { ok: false, code: mapped.code, error: mapped.message },
      { status: mapped.status },
    );
  }
}
