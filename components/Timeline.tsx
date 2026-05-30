import { SectionCard } from "@/components/Card";
import { CheckIcon, ClockIcon, FlagIcon, FolderIcon } from "@/components/Icons";
import { cx, formatDateTime, timeAgo } from "@/lib/utils";
import type { ActivityItem } from "@/types";

/** Icon + color per activity type. */
function iconFor(type: ActivityItem["type"]) {
  switch (type) {
    case "milestone":
      return { node: <FlagIcon className="h-3.5 w-3.5" />, ring: "bg-violet-500" };
    case "status":
      return { node: <CheckIcon className="h-3.5 w-3.5" />, ring: "bg-emerald-500" };
    case "created":
      return { node: <FolderIcon className="h-3.5 w-3.5" />, ring: "bg-sky-500" };
    case "note":
      return { node: <ClockIcon className="h-3.5 w-3.5" />, ring: "bg-amber-500" };
    default:
      return { node: <ClockIcon className="h-3.5 w-3.5" />, ring: "bg-brand-500" };
  }
}

/** Activity feed / timeline rendered as a vertical thread. */
export function Timeline({ items }: { items: ActivityItem[] }) {
  return (
    <SectionCard title="Activity" icon={<ClockIcon className="h-4 w-4" />}>
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-400 dark:text-slate-500">
          No recent activity.
        </p>
      ) : (
        <ol className="relative space-y-5">
          {items.map((item, index) => {
            const isLast = index === items.length - 1;
            const icon = iconFor(item.type);
            return (
              <li key={item.id} className="relative flex gap-3.5">
                {!isLast ? (
                  <span
                    className="absolute left-[13px] top-7 h-[calc(100%+4px)] w-0.5 bg-slate-200 dark:bg-slate-700"
                    aria-hidden
                  />
                ) : null}
                <span
                  className={cx(
                    "z-10 mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-full text-white ring-4 ring-white dark:ring-slate-900",
                    icon.ring,
                  )}
                >
                  {icon.node}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {item.title}
                  </p>
                  {item.description ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">{item.description}</p>
                  ) : null}
                  <p
                    className="text-xs text-slate-400 dark:text-slate-500"
                    title={formatDateTime(item.timestamp)}
                  >
                    {timeAgo(item.timestamp)}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </SectionCard>
  );
}
