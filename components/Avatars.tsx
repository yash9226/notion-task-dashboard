import { cx, initials } from "@/lib/utils";

/**
 * Deterministic color per name so avatars are stable across renders/refreshes.
 */
const PALETTE = [
  "bg-indigo-500",
  "bg-sky-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-violet-500",
  "bg-teal-500",
];

function colorFor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}

interface AvatarsProps {
  names: string[];
  max?: number;
}

/** Overlapping avatar stack with a "+N" overflow chip. */
export function Avatars({ names, max = 5 }: AvatarsProps) {
  if (names.length === 0) {
    return <span className="text-sm text-slate-400 dark:text-slate-500">Unassigned</span>;
  }

  const shown = names.slice(0, max);
  const overflow = names.length - shown.length;

  return (
    <div className="flex items-center">
      <div className="flex -space-x-2">
        {shown.map((name) => (
          <span
            key={name}
            title={name}
            className={cx(
              "inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold text-white ring-2 ring-white dark:ring-slate-900",
              colorFor(name),
            )}
          >
            {initials(name) || "?"}
          </span>
        ))}
        {overflow > 0 ? (
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-600 ring-2 ring-white dark:bg-slate-700 dark:text-slate-200 dark:ring-slate-900">
            +{overflow}
          </span>
        ) : null}
      </div>
    </div>
  );
}
