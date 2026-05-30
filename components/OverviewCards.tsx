import type { ReactNode } from "react";

import { Card } from "@/components/Card";
import { StatusBadge } from "@/components/StatusBadge";
import { Avatars } from "@/components/Avatars";
import { CalendarIcon, ChartIcon, ClockIcon, UsersIcon } from "@/components/Icons";
import { daysUntil, formatDate } from "@/lib/utils";
import type { ProjectData } from "@/types";

interface StatCardProps {
  icon: ReactNode;
  label: string;
  children: ReactNode;
  hint?: ReactNode;
}

function StatCard({ icon, label, children, hint }: StatCardProps) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2 text-slate-400 dark:text-slate-500">
        <span className="[&>svg]:h-4 [&>svg]:w-4">{icon}</span>
        <span className="text-xs font-medium uppercase tracking-wide">{label}</span>
      </div>
      <div className="mt-3 text-slate-900 dark:text-slate-100">{children}</div>
      {hint ? <div className="mt-1 text-xs text-slate-400 dark:text-slate-500">{hint}</div> : null}
    </Card>
  );
}

/** Renders a friendly deadline hint such as "in 12 days" or "overdue by 3 days". */
function deadlineHint(deadline: string | null): string | null {
  const days = daysUntil(deadline);
  if (days === null) return null;
  if (days === 0) return "Due today";
  if (days > 0) return `in ${days} day${days === 1 ? "" : "s"}`;
  const overdue = Math.abs(days);
  return `overdue by ${overdue} day${overdue === 1 ? "" : "s"}`;
}

/** The four headline metric cards at the top of the dashboard. */
export function OverviewCards({ project }: { project: ProjectData }) {
  const hint = deadlineHint(project.deadline);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard icon={<ClockIcon />} label="Status">
        <StatusBadge status={project.status} />
      </StatCard>

      <StatCard
        icon={<ChartIcon />}
        label="Progress"
        hint={project.progress >= 100 ? "Complete" : "On track"}
      >
        <span className="text-2xl font-bold tabular-nums">{project.progress}%</span>
      </StatCard>

      <StatCard icon={<CalendarIcon />} label="Deadline" hint={hint ?? undefined}>
        <span className="text-lg font-semibold">{formatDate(project.deadline)}</span>
      </StatCard>

      <StatCard icon={<UsersIcon />} label="Assigned team">
        <Avatars names={project.team} />
      </StatCard>
    </div>
  );
}
