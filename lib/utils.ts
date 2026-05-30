import type { ProjectStatus } from "@/types";

/** Clamp a number into the inclusive [min, max] range. */
export function clamp(value: number, min = 0, max = 100): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Format an ISO date string for display, e.g. "Jun 14, 2026".
 * Returns a friendly fallback for missing/invalid dates.
 */
export function formatDate(
  iso: string | null | undefined,
  opts: Intl.DateTimeFormatOptions = { year: "numeric", month: "short", day: "numeric" },
): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", opts).format(date);
}

/** Format an ISO timestamp with date + time, e.g. "Jun 14, 2026, 3:45 PM". */
export function formatDateTime(iso: string | null | undefined): string {
  return formatDate(iso, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/**
 * Human-friendly "time ago" string, e.g. "3 minutes ago", "just now".
 * Used for the auto-refresh indicator and the activity feed.
 */
export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";

  const seconds = Math.round((Date.now() - date.getTime()) / 1000);
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds} seconds ago`;

  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;

  const days = Math.round(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;

  const months = Math.round(days / 30);
  if (months < 12) return `${months} month${months === 1 ? "" : "s"} ago`;

  const years = Math.round(months / 12);
  return `${years} year${years === 1 ? "" : "s"} ago`;
}

/** Number of days until a deadline (negative if overdue), or null if no date. */
export function daysUntil(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const ms = date.getTime() - Date.now();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

/**
 * Map a project status to a set of Tailwind classes for the status badge.
 * Matching is case-insensitive and tolerant of unknown/custom statuses.
 */
export function statusStyles(status: ProjectStatus): {
  label: string;
  badge: string;
  dot: string;
} {
  const normalized = String(status).trim().toLowerCase();

  const map: Record<string, { badge: string; dot: string }> = {
    "completed": {
      badge:
        "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/30",
      dot: "bg-emerald-500",
    },
    "in progress": {
      badge:
        "bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-400/30",
      dot: "bg-blue-500",
    },
    "in review": {
      badge:
        "bg-violet-50 text-violet-700 ring-violet-600/20 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-400/30",
      dot: "bg-violet-500",
    },
    "planning": {
      badge:
        "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/30",
      dot: "bg-amber-500",
    },
    "on hold": {
      badge:
        "bg-orange-50 text-orange-700 ring-orange-600/20 dark:bg-orange-500/10 dark:text-orange-300 dark:ring-orange-400/30",
      dot: "bg-orange-500",
    },
    "blocked": {
      badge:
        "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-400/30",
      dot: "bg-rose-500",
    },
    "not started": {
      badge:
        "bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-500/10 dark:text-slate-300 dark:ring-slate-400/30",
      dot: "bg-slate-400",
    },
    "cancelled": {
      badge:
        "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-400/30",
      dot: "bg-rose-500",
    },
  };

  const fallback = {
    badge:
      "bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-500/10 dark:text-slate-300 dark:ring-slate-400/30",
    dot: "bg-slate-400",
  };

  return { label: String(status), ...(map[normalized] ?? fallback) };
}

/**
 * Map a task priority to badge classes. Tolerant of unknown/custom priorities
 * (falls back to a neutral style).
 */
export function priorityStyles(priority: string): { label: string; badge: string; dot: string } {
  const p = String(priority).trim().toLowerCase();

  if (/high|urgent|critical|p0|p1/.test(p)) {
    return {
      label: String(priority),
      badge:
        "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-400/30",
      dot: "bg-rose-500",
    };
  }
  if (/med|normal|p2/.test(p)) {
    return {
      label: String(priority),
      badge:
        "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/30",
      dot: "bg-amber-500",
    };
  }
  if (/low|p3|p4/.test(p)) {
    return {
      label: String(priority),
      badge:
        "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/30",
      dot: "bg-emerald-500",
    };
  }
  return {
    label: String(priority),
    badge:
      "bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-500/10 dark:text-slate-300 dark:ring-slate-400/30",
    dot: "bg-slate-400",
  };
}

/** Color the progress bar fill based on completion. */
export function progressColor(progress: number): string {
  if (progress >= 100) return "bg-emerald-500";
  if (progress >= 66) return "bg-blue-500";
  if (progress >= 33) return "bg-amber-500";
  return "bg-rose-500";
}

/** Build initials from a name, e.g. "Jane Doe" -> "JD". */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/** Tailwind utility merge helper (no external dep). Filters falsy values. */
export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
