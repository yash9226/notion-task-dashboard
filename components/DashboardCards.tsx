import type { ReactNode } from "react";

import { Card } from "@/components/Card";
import { ProgressBar } from "@/components/ProgressBar";
import { AlertIcon, CheckIcon, FireIcon, ListChecksIcon } from "@/components/Icons";
import type { DashboardStats } from "@/types/tasks";

interface StatCardProps {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  accent: string;
  children?: ReactNode;
}

function StatCard({ icon, label, value, accent, children }: StatCardProps) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
          {label}
        </span>
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${accent}`}>
          {icon}
        </span>
      </div>
      <div className="mt-3 text-3xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
        {value}
      </div>
      {children ? <div className="mt-3">{children}</div> : null}
    </Card>
  );
}

/** The four headline KPI cards (total / completed / overdue / due soon). */
export function DashboardCards({ stats }: { stats: DashboardStats }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        label="Total tasks"
        value={stats.total}
        icon={<ListChecksIcon className="h-5 w-5 text-brand-600 dark:text-brand-300" />}
        accent="bg-brand-50 dark:bg-brand-500/10"
      >
        <p className="text-xs text-slate-400 dark:text-slate-500">
          {stats.inProgress} in progress · {stats.unscheduled} unscheduled
        </p>
      </StatCard>

      <StatCard
        label="Completed"
        value={stats.completed}
        icon={<CheckIcon className="h-5 w-5 text-emerald-600 dark:text-emerald-300" />}
        accent="bg-emerald-50 dark:bg-emerald-500/10"
      >
        <ProgressBar value={stats.completionRate} showLabel={false} />
        <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
          {stats.completionRate}% completion rate
        </p>
      </StatCard>

      <StatCard
        label="Overdue"
        value={stats.overdue}
        icon={<FireIcon className="h-5 w-5 text-rose-600 dark:text-rose-300" />}
        accent="bg-rose-50 dark:bg-rose-500/10"
      >
        <p className="text-xs text-slate-400 dark:text-slate-500">
          {stats.overdue === 0 ? "Nothing past due" : "Needs attention"}
        </p>
      </StatCard>

      <StatCard
        label="Due soon"
        value={stats.dueSoon}
        icon={<AlertIcon className="h-5 w-5 text-amber-600 dark:text-amber-300" />}
        accent="bg-amber-50 dark:bg-amber-500/10"
      >
        <p className="text-xs text-slate-400 dark:text-slate-500">Within the next 7 days</p>
      </StatCard>
    </div>
  );
}
