import { SectionCard } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { ChartIcon } from "@/components/Icons";
import type { ChartDatum } from "@/types/tasks";

const SIZE = 168;
const THICKNESS = 24;
const RADIUS = (SIZE - THICKNESS) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const CENTER = SIZE / 2;

/**
 * Pie/donut chart for task statuses, drawn with pure SVG (no chart library).
 * Each slice is a circle whose visible arc is controlled via stroke-dasharray,
 * offset so slices sit end-to-end. Rotated -90° so it starts at the top.
 */
export function StatusChart({ data }: { data: ChartDatum[] }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <SectionCard title="Tasks by status" icon={<ChartIcon className="h-4 w-4" />}>
      {total === 0 ? (
        <EmptyState title="No tasks" description="Status breakdown will appear here." />
      ) : (
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-around">
          <div className="relative" style={{ width: SIZE, height: SIZE }}>
            <svg
              viewBox={`0 0 ${SIZE} ${SIZE}`}
              width={SIZE}
              height={SIZE}
              role="img"
              aria-label="Task status distribution"
            >
              <g transform={`rotate(-90 ${CENTER} ${CENTER})`}>
                {(() => {
                  let offset = 0;
                  return data.map((d) => {
                    const fraction = d.value / total;
                    const dash = fraction * CIRCUMFERENCE;
                    const circle = (
                      <circle
                        key={d.label}
                        cx={CENTER}
                        cy={CENTER}
                        r={RADIUS}
                        fill="none"
                        stroke={d.color}
                        strokeWidth={THICKNESS}
                        strokeDasharray={`${dash} ${CIRCUMFERENCE - dash}`}
                        strokeDashoffset={-offset}
                      >
                        <title>{`${d.label}: ${d.value} (${Math.round(fraction * 100)}%)`}</title>
                      </circle>
                    );
                    offset += dash;
                    return circle;
                  });
                })()}
              </g>
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {total}
              </span>
              <span className="text-xs text-slate-400 dark:text-slate-500">tasks</span>
            </div>
          </div>

          {/* Legend */}
          <ul className="w-full space-y-2 sm:w-auto sm:min-w-[140px]">
            {data.map((d) => (
              <li key={d.label} className="flex items-center justify-between gap-4 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 flex-none rounded-full"
                    style={{ backgroundColor: d.color }}
                    aria-hidden
                  />
                  <span className="truncate text-slate-600 dark:text-slate-300">{d.label}</span>
                </span>
                <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {d.value}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </SectionCard>
  );
}
