import { FilterIcon, SearchIcon, XIcon } from "@/components/Icons";
import type { TaskFilters } from "@/types/tasks";

interface FiltersProps {
  filters: TaskFilters;
  options: { assignees: string[]; statuses: string[]; priorities: string[] };
  onChange: (next: Partial<TaskFilters>) => void;
  onClear: () => void;
  resultCount: number;
  totalCount: number;
}

const selectClass =
  "h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 shadow-sm transition focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200";

/** Filter controls for the task table: search + assignee/status/priority. */
export function Filters({ filters, options, onChange, onClear, resultCount, totalCount }: FiltersProps) {
  const hasActiveFilter =
    Boolean(filters.assignee || filters.status || filters.priority || filters.query.trim());

  return (
    <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
        <FilterIcon className="h-4 w-4 text-slate-400 dark:text-slate-500" />
        Tasks
        <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          {resultCount}
          {resultCount !== totalCount ? ` / ${totalCount}` : ""}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Search */}
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={filters.query}
            onChange={(e) => onChange({ query: e.target.value })}
            placeholder="Search tasks…"
            aria-label="Search tasks by name"
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-sm text-slate-700 shadow-sm transition focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 sm:w-44"
          />
        </div>

        <select
          className={selectClass}
          value={filters.assignee}
          onChange={(e) => onChange({ assignee: e.target.value })}
          aria-label="Filter by assignee"
        >
          <option value="">All assignees</option>
          {options.assignees.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>

        <select
          className={selectClass}
          value={filters.status}
          onChange={(e) => onChange({ status: e.target.value })}
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {options.statuses.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          className={selectClass}
          value={filters.priority}
          onChange={(e) => onChange({ priority: e.target.value })}
          aria-label="Filter by priority"
        >
          <option value="">All priorities</option>
          {options.priorities.map((pr) => (
            <option key={pr} value={pr}>
              {pr}
            </option>
          ))}
        </select>

        {hasActiveFilter ? (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <XIcon className="h-3.5 w-3.5" />
            Clear
          </button>
        ) : null}
      </div>
    </div>
  );
}
