import { SectionCard } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { PriorityBadge } from "@/components/PriorityBadge";
import { CalendarIcon } from "@/components/Icons";
import { cx, formatDate } from "@/lib/utils";
import { daysFromToday } from "@/lib/task-stats";
import type { Task } from "@/types/tasks";

/** Urgency styling + label from days-until-due. */
function urgency(days: number | null): { label: string; bar: string; text: string } {
  if (days === null) return { label: "No date", bar: "bg-slate-300", text: "text-slate-400" };
  if (days < 0)
    return {
      label: `${Math.abs(days)}d overdue`,
      bar: "bg-rose-500",
      text: "text-rose-600 dark:text-rose-400",
    };
  if (days === 0) return { label: "Due today", bar: "bg-amber-500", text: "text-amber-600 dark:text-amber-400" };
  if (days <= 7)
    return { label: `in ${days}d`, bar: "bg-amber-400", text: "text-amber-600 dark:text-amber-400" };
  return { label: `in ${days}d`, bar: "bg-emerald-500", text: "text-emerald-600 dark:text-emerald-400" };
}

/** Upcoming + overdue deadlines, soonest first (a compact deadline visualization). */
export function DeadlineList({ tasks }: { tasks: Task[] }) {
  return (
    <SectionCard title="Upcoming deadlines" icon={<CalendarIcon className="h-4 w-4" />}>
      {tasks.length === 0 ? (
        <EmptyState
          title="All clear"
          description="No upcoming or overdue deadlines."
          icon={<CalendarIcon className="h-6 w-6" />}
        />
      ) : (
        <ul className="space-y-3">
          {tasks.map((t) => {
            const days = daysFromToday(t.dueDate);
            const u = urgency(days);
            return (
              <li key={t.id} className="flex items-stretch gap-3">
                <span className={cx("w-1 flex-none rounded-full", u.bar)} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                    {t.name}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2 text-xs">
                    <span className="text-slate-400 dark:text-slate-500">
                      {formatDate(t.dueDate)}
                    </span>
                    <span className={cx("font-medium", u.text)}>· {u.label}</span>
                  </div>
                </div>
                <PriorityBadge priority={t.priority} className="self-center" />
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}
