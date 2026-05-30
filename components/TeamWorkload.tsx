import { SectionCard } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { UsersIcon } from "@/components/Icons";
import { cx, initials } from "@/lib/utils";
import type { StatGroup } from "@/types/tasks";
import { UNASSIGNED_LABEL } from "@/lib/task-stats";

const BAR_PALETTE = [
  "bg-indigo-500",
  "bg-sky-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-violet-500",
];

function barColor(name: string, index: number): string {
  if (name === UNASSIGNED_LABEL) return "bg-slate-400 dark:bg-slate-500";
  return BAR_PALETTE[index % BAR_PALETTE.length];
}

/** Per-assignee workload as a ranked list of proportional bars. */
export function TeamWorkload({ byAssignee }: { byAssignee: StatGroup[] }) {
  const max = Math.max(1, ...byAssignee.map((g) => g.count));

  return (
    <SectionCard title="Team workload" icon={<UsersIcon className="h-4 w-4" />}>
      {byAssignee.length === 0 ? (
        <EmptyState title="No tasks" description="Assignee workload will appear here." />
      ) : (
        <ul className="space-y-3.5">
          {byAssignee.map((g, i) => (
            <li key={g.key} className="flex items-center gap-3">
              <span
                className={cx(
                  "flex h-7 w-7 flex-none items-center justify-center rounded-full text-[10px] font-semibold text-white",
                  barColor(g.key, i),
                )}
              >
                {g.key === UNASSIGNED_LABEL ? "—" : initials(g.key) || "?"}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm text-slate-700 dark:text-slate-200">
                    {g.key}
                  </span>
                  <span className="text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                    {g.count}
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={cx("h-full rounded-full", barColor(g.key, i))}
                    style={{ width: `${(g.count / max) * 100}%` }}
                  />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
