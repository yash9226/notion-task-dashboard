"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/ErrorState";

/**
 * Route error boundary. Catches failures from the server component (e.g. Notion
 * is unreachable on the initial load) and offers a retry via `reset()`.
 */
export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[client dashboard] render error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 dark:bg-slate-950">
      <div className="w-full max-w-md">
        <ErrorState
          title="Couldn't load this dashboard"
          description="We hit a problem loading the latest project data. This is usually temporary."
          onRetry={reset}
        />
      </div>
    </div>
  );
}
