import { SectionCard } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { FlagIcon } from "@/components/Icons";
import type { ChartDatum } from "@/types/tasks";

/**
 * Vertical bar chart for task priorities (CSS-based, fully responsive).
 * Bar heights are proportional to the largest category.
 */
export function PriorityChart({ data }: { data: ChartDatum[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <SectionCard title="Tasks by priority" icon={<FlagIcon className="h-4 w-4" />}>
      {total === 0 ? (
        <EmptyState title="No tasks" description="Priority breakdown will appear here." />
      ) : (
        <div className="flex h-48 items-end justify-around gap-4 pt-4">
          {data.map((d) => {
            const heightPct = Math.max(6, (d.value / max) * 100);
            return (
              <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {d.value}
                </span>
                <div
                  className="w-full max-w-[64px] rounded-t-lg transition-all duration-500"
                  style={{ height: `${heightPct}%`, backgroundColor: d.color }}
                  title={`${d.label}: ${d.value}`}
                />
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {d.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </SectionCard>
  );
}
