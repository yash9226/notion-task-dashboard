import { clamp, cx, progressColor } from "@/lib/utils";

interface ProgressBarProps {
  /** 0-100. Values outside the range are clamped. */
  value: number;
  showLabel?: boolean;
  className?: string;
}

/** Accessible, animated progress bar with a color that scales with completion. */
export function ProgressBar({ value, showLabel = true, className }: ProgressBarProps) {
  const v = clamp(Math.round(value));

  return (
    <div className={className}>
      {showLabel ? (
        <div className="mb-1.5 flex items-center justify-between text-sm">
          <span className="font-medium text-slate-600 dark:text-slate-300">Progress</span>
          <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {v}%
          </span>
        </div>
      ) : null}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
        <div
          className={cx("h-full rounded-full transition-all duration-700 ease-out", progressColor(v))}
          style={{ width: `${v}%` }}
          role="progressbar"
          aria-valuenow={v}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Project progress"
        />
      </div>
    </div>
  );
}
