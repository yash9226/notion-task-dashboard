"use client";

import { AlertIcon, RefreshIcon } from "@/components/Icons";

interface ErrorStateProps {
  title?: string;
  description?: string;
  /** When provided, renders a retry button. */
  onRetry?: () => void;
}

/** Friendly error panel with an optional retry action. */
export function ErrorState({
  title = "Something went wrong",
  description = "We couldn't load this dashboard. Please try again in a moment.",
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 px-6 py-12 text-center dark:border-rose-900/50 dark:bg-rose-950/30">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-500 dark:bg-rose-900/40 dark:text-rose-300">
        <AlertIcon className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-sm font-semibold text-rose-900 dark:text-rose-100">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-rose-700/80 dark:text-rose-200/70">{description}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
        >
          <RefreshIcon className="h-4 w-4" />
          Try again
        </button>
      ) : null}
    </div>
  );
}
