import type { ReactNode } from "react";
import { FolderIcon } from "@/components/Icons";

interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: ReactNode;
}

/** Neutral placeholder for "nothing here yet" situations. */
export function EmptyState({
  title = "Nothing here yet",
  description = "There's no data to show right now. Check back soon.",
  icon,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900/50">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
        {icon ?? <FolderIcon className="h-6 w-6" />}
      </div>
      <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">{description}</p>
    </div>
  );
}
