import { DashboardSkeleton } from "@/components/Skeleton";

/**
 * Route-level loading UI. Next.js shows this instantly while the server
 * component for the dashboard is fetching from Notion.
 */
export default function Loading() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <div className="h-1.5 w-full bg-brand-600" />
      <DashboardSkeleton />
    </div>
  );
}
