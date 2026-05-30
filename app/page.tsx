import Link from "next/link";

import { TaskDashboard } from "@/components/TaskDashboard";
import { AlertIcon } from "@/components/Icons";
import { getTasks, mapNotionError } from "@/lib/notion-tasks";

/**
 * Homepage = the Task Allocator analytics dashboard.
 *
 * Server Component: validates config + fetches the initial task set on the
 * server (Notion key stays server-side, fast first paint), then hands off to
 * the <TaskDashboard> client component which polls for live updates.
 *
 * `force-dynamic` ensures the render reflects current Notion data rather than a
 * build-time snapshot.
 */
export const dynamic = "force-dynamic";

/** Refresh cadence from env, defaulting to 30s. */
function getRefreshInterval(): number {
  const raw = Number(process.env.NEXT_PUBLIC_REFRESH_INTERVAL_SECONDS);
  return Number.isFinite(raw) && raw >= 5 ? raw : 30;
}

export default async function HomePage() {
  try {
    const { tasks, source, statusOptions, priorityOptions } = await getTasks();
    return (
      <TaskDashboard
        initialTasks={tasks}
        initialSource={source}
        initialStatusOptions={statusOptions}
        initialPriorityOptions={priorityOptions}
        refreshIntervalSeconds={getRefreshInterval()}
      />
    );
  } catch (error) {
    // Surface configuration / upstream problems with a clear, actionable message
    // instead of crashing.
    const mapped = mapNotionError(error);
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 dark:bg-slate-950">
        <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center dark:border-rose-900/50 dark:bg-rose-950/30">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-500 dark:bg-rose-900/40 dark:text-rose-300">
            <AlertIcon className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-lg font-semibold text-rose-900 dark:text-rose-100">
            Couldn&apos;t load tasks
          </h1>
          <p className="mt-2 text-sm text-rose-700/80 dark:text-rose-200/70">{mapped.message}</p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center justify-center rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-rose-700"
          >
            Try again
          </Link>
        </div>
      </div>
    );
  }
}
