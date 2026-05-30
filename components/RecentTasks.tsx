import { SectionCard } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { StatusBadge } from "@/components/StatusBadge";
import { ClockIcon } from "@/components/Icons";
import { timeAgo, formatDateTime } from "@/lib/utils";
import type { Task } from "@/types/tasks";

/** Compact list of the most recently edited tasks. */
export function RecentTasks({ tasks }: { tasks: Task[] }) {
  return (
    <SectionCard title="Recently updated" icon={<ClockIcon className="h-4 w-4" />}>
      {tasks.length === 0 ? (
        <EmptyState title="No tasks" description="Recent activity will appear here." />
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {tasks.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                  {t.name}
                </p>
                <p
                  className="text-xs text-slate-400 dark:text-slate-500"
                  title={formatDateTime(t.lastEdited)}
                >
                  {timeAgo(t.lastEdited)}
                </p>
              </div>
              <StatusBadge status={t.status} className="flex-none" />
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
