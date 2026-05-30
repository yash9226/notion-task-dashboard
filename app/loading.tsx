import { TasksDashboardSkeleton } from "@/components/Skeleton";

/** Shown instantly while the homepage server component fetches from Notion. */
export default function Loading() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <div className="h-1.5 w-full bg-brand-600" />
      <div className="border-b border-slate-200 bg-white px-4 py-5 dark:border-slate-800 dark:bg-slate-900 sm:px-6 lg:px-8">
        <div className="mx-auto h-11 max-w-7xl" />
      </div>
      <TasksDashboardSkeleton />
    </div>
  );
}
