import { StatusBadge } from "@/components/StatusBadge";
import { PriorityBadge } from "@/components/PriorityBadge";
import { Avatars } from "@/components/Avatars";
import { EmptyState } from "@/components/EmptyState";
import { InlineSelect } from "@/components/InlineSelect";
import { ExternalLinkIcon, InboxIcon } from "@/components/Icons";
import { cx, formatDate } from "@/lib/utils";
import { isOverdue } from "@/lib/task-stats";
import type { Task, TaskUpdateInput } from "@/types/tasks";

interface TaskTableProps {
  tasks: Task[];
  statusOptions: string[];
  priorityOptions: string[];
  /** Persist a status/priority edit (optimistic update + rollback owned by parent). */
  onUpdateTask: (id: string, updates: TaskUpdateInput) => void | Promise<void>;
}

/** Responsive task table with inline-editable status & priority. */
export function TaskTable({ tasks, statusOptions, priorityOptions, onUpdateTask }: TaskTableProps) {
  if (tasks.length === 0) {
    return (
      <div className="p-5">
        <EmptyState
          title="No tasks match"
          description="Try adjusting or clearing the filters above."
          icon={<InboxIcon className="h-6 w-6" />}
        />
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800 dark:text-slate-500">
            <th className="px-5 py-3 font-medium">Task</th>
            <th className="px-3 py-3 font-medium">Assignee</th>
            <th className="px-3 py-3 font-medium">Status</th>
            <th className="px-3 py-3 font-medium">Priority</th>
            <th className="px-3 py-3 font-medium">Due</th>
            <th className="px-5 py-3 font-medium text-right">Link</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50 dark:divide-slate-800/60">
          {tasks.map((t) => {
            const overdue = isOverdue(t);
            return (
              <tr
                key={t.id}
                className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
              >
                <td className="px-5 py-3.5 align-top">
                  <p className="font-medium text-slate-900 dark:text-slate-100">{t.name}</p>
                  {t.description ? (
                    <p className="mt-0.5 line-clamp-1 max-w-xs text-xs text-slate-400 dark:text-slate-500">
                      {t.description}
                    </p>
                  ) : null}
                </td>
                <td className="px-3 py-3.5 align-middle">
                  <Avatars names={t.assignees} max={3} />
                </td>
                <td className="px-3 py-3.5 align-middle">
                  <InlineSelect
                    value={t.status}
                    options={statusOptions}
                    ariaLabel={`Change status for ${t.name}`}
                    onChange={(next) => onUpdateTask(t.id, { status: next })}
                    renderOption={(v) => <StatusBadge status={v} />}
                  />
                </td>
                <td className="px-3 py-3.5 align-middle">
                  <InlineSelect
                    value={t.priority}
                    options={priorityOptions}
                    ariaLabel={`Change priority for ${t.name}`}
                    onChange={(next) => onUpdateTask(t.id, { priority: next })}
                    renderOption={(v) => <PriorityBadge priority={v} />}
                  />
                </td>
                <td className="px-3 py-3.5 align-middle whitespace-nowrap">
                  <span
                    className={cx(
                      "text-sm",
                      overdue
                        ? "font-medium text-rose-600 dark:text-rose-400"
                        : "text-slate-600 dark:text-slate-300",
                    )}
                  >
                    {formatDate(t.dueDate)}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right align-middle">
                  {t.link ? (
                    <a
                      href={t.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-slate-800"
                      aria-label={`Open link for ${t.name}`}
                    >
                      <ExternalLinkIcon className="h-4 w-4" />
                    </a>
                  ) : (
                    <span className="text-slate-300 dark:text-slate-600">—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
