import { SectionCard } from "@/components/Card";
import { CheckIcon, FlagIcon } from "@/components/Icons";
import { cx, formatDate } from "@/lib/utils";
import type { Milestone } from "@/types";

/** Vertical milestone checklist with a connecting progress rail. */
export function MilestoneTracker({ milestones }: { milestones: Milestone[] }) {
  if (milestones.length === 0) return null;

  const completed = milestones.filter((m) => m.completed).length;

  return (
    <SectionCard
      title="Milestones"
      icon={<FlagIcon className="h-4 w-4" />}
      action={
        <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
          {completed}/{milestones.length} done
        </span>
      }
    >
      <ol className="relative space-y-5">
        {milestones.map((ms, index) => {
          const isLast = index === milestones.length - 1;
          return (
            <li key={ms.id} className="relative flex gap-3.5">
              {!isLast ? (
                <span
                  className={cx(
                    "absolute left-[11px] top-7 h-[calc(100%+4px)] w-0.5",
                    ms.completed ? "bg-emerald-500" : "bg-slate-200 dark:bg-slate-700",
                  )}
                  aria-hidden
                />
              ) : null}
              <span
                className={cx(
                  "z-10 mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full ring-4 ring-white dark:ring-slate-900",
                  ms.completed
                    ? "bg-emerald-500 text-white"
                    : "border-2 border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900",
                )}
              >
                {ms.completed ? <CheckIcon className="h-3.5 w-3.5" /> : null}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className={cx(
                    "text-sm font-medium",
                    ms.completed
                      ? "text-slate-900 dark:text-slate-100"
                      : "text-slate-600 dark:text-slate-300",
                  )}
                >
                  {ms.title}
                </p>
                {ms.date ? (
                  <p className="text-xs text-slate-400 dark:text-slate-500">{formatDate(ms.date)}</p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </SectionCard>
  );
}
