import type { ReactNode } from "react";
import { cx } from "@/lib/utils";

interface CardProps {
  children: ReactNode;
  className?: string;
}

/** Base surface used across the dashboard. */
export function Card({ children, className }: CardProps) {
  return (
    <div
      className={cx(
        "rounded-2xl border border-slate-200 bg-white shadow-sm",
        "dark:border-slate-800 dark:bg-slate-900",
        className,
      )}
    >
      {children}
    </div>
  );
}

interface SectionCardProps extends CardProps {
  title: string;
  icon?: ReactNode;
  action?: ReactNode;
}

/** A card with a titled header row, used for the larger dashboard sections. */
export function SectionCard({ title, icon, action, children, className }: SectionCardProps) {
  return (
    <Card className={className}>
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          {icon ? <span className="text-slate-400 dark:text-slate-500">{icon}</span> : null}
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </Card>
  );
}
