import { cx, priorityStyles } from "@/lib/utils";

/** Colored pill for task priority (High / Medium / Low / custom). */
export function PriorityBadge({ priority, className }: { priority: string; className?: string }) {
  const s = priorityStyles(priority);
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset",
        s.badge,
        className,
      )}
    >
      <span className={cx("h-1.5 w-1.5 rounded-full", s.dot)} aria-hidden />
      {s.label}
    </span>
  );
}
