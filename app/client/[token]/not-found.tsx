import Link from "next/link";
import { LockIcon } from "@/components/Icons";

/**
 * Shown when a token is malformed or doesn't match any project. We intentionally
 * keep the message generic so it can't be used to probe which tokens exist.
 */
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center dark:bg-slate-950">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
        <LockIcon className="h-7 w-7" />
      </div>
      <h1 className="mt-6 text-2xl font-bold text-slate-900 dark:text-slate-100">
        Dashboard not found
      </h1>
      <p className="mt-2 max-w-md text-slate-600 dark:text-slate-400">
        This link is invalid or has expired. Please check the link your team shared with you, or
        reach out to your project contact for an updated one.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
      >
        Go home
      </Link>
    </div>
  );
}
