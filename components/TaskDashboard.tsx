"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { DashboardCards } from "@/components/DashboardCards";
import { StatusChart } from "@/components/StatusChart";
import { PriorityChart } from "@/components/PriorityChart";
import { TeamWorkload } from "@/components/TeamWorkload";
import { DeadlineList } from "@/components/DeadlineList";
import { RecentTasks } from "@/components/RecentTasks";
import { TaskTable } from "@/components/TaskTable";
import { Filters } from "@/components/Filters";
import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ListChecksIcon, RefreshIcon } from "@/components/Icons";
import { useToast } from "@/components/Toast";
import { cx, formatDateTime, timeAgo } from "@/lib/utils";
import {
  applyFilters,
  calculateDashboardStats,
  deriveFilterOptions,
  priorityChartData,
  recentTasks,
  statusChartData,
  upcomingDeadlines,
} from "@/lib/task-stats";
import type {
  Task,
  TaskDataSource,
  TaskFilters,
  TaskUpdateInput,
  TaskUpdateResponse,
  TasksApiResponse,
} from "@/types/tasks";

interface TaskDashboardProps {
  initialTasks: Task[];
  initialSource: TaskDataSource;
  initialStatusOptions: string[];
  initialPriorityOptions: string[];
  refreshIntervalSeconds: number;
}

/** Fields that can be optimistically pending while a PATCH is in flight. */
type PendingEdit = Partial<Pick<Task, "status" | "priority">>;

const EMPTY_FILTERS: TaskFilters = { assignee: "", status: "", priority: "", query: "" };

/**
 * Main analytics shell.
 *
 * Renders server-fetched `initialTasks` immediately, then polls `/api/tasks`
 * every `refreshIntervalSeconds` for live updates (paused while the tab is
 * hidden). KPI cards, charts and sidebar reflect ALL tasks; the table is
 * filtered by the active filters so the overview stays stable while you drill in.
 */
export function TaskDashboard({
  initialTasks,
  initialSource,
  initialStatusOptions,
  initialPriorityOptions,
  refreshIntervalSeconds,
}: TaskDashboardProps) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [source, setSource] = useState<TaskDataSource>(initialSource);
  const [statusOptions, setStatusOptions] = useState<string[]>(initialStatusOptions);
  const [priorityOptions, setPriorityOptions] = useState<string[]>(initialPriorityOptions);
  const [fetchedAt, setFetchedAt] = useState<string>(new Date().toISOString());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskFilters>(EMPTY_FILTERS);
  const [, forceTick] = useState(0);

  const { toast } = useToast();

  const inFlight = useRef(false);
  // Latest tasks, readable inside async callbacks without stale closures.
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;
  // Edits awaiting reconciliation — overlaid on top of polled data so a poll
  // can't visually revert an in-progress change.
  const pendingRef = useRef<Map<string, PendingEdit>>(new Map());

  /** Overlay any pending optimistic edits on a freshly fetched task list. */
  const overlayPending = useCallback((list: Task[]): Task[] => {
    if (pendingRef.current.size === 0) return list;
    return list.map((t) =>
      pendingRef.current.has(t.id) ? { ...t, ...pendingRef.current.get(t.id) } : t,
    );
  }, []);

  const refresh = useCallback(
    async (silent = false) => {
      if (inFlight.current) return;
      inFlight.current = true;
      if (!silent) setIsRefreshing(true);
      try {
        const res = await fetch("/api/tasks", { cache: "no-store" });
        const json: TasksApiResponse = await res.json();
        if (json.ok) {
          setTasks(overlayPending(json.tasks));
          setSource(json.source);
          setStatusOptions(json.statusOptions);
          setPriorityOptions(json.priorityOptions);
          setFetchedAt(json.fetchedAt);
          setError(null);
        } else {
          setError(json.error);
        }
      } catch {
        setError("Network error — will retry automatically.");
      } finally {
        inFlight.current = false;
        setIsRefreshing(false);
      }
    },
    [overlayPending],
  );

  /**
   * Inline edit handler: optimistically update the row, PATCH the backend, then
   * reconcile with the authoritative server task. Rolls back + toasts on failure.
   */
  const handleUpdateTask = useCallback(
    async (id: string, updates: TaskUpdateInput) => {
      const previous = tasksRef.current.find((t) => t.id === id);
      if (!previous) return;
      const snapshot: PendingEdit = { status: previous.status, priority: previous.priority };

      // 1) Optimistic UI + remember the edit so polling won't clobber it.
      pendingRef.current.set(id, { ...pendingRef.current.get(id), ...updates });
      setTasks((list) => list.map((t) => (t.id === id ? { ...t, ...updates } : t)));

      try {
        const res = await fetch(`/api/tasks/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates),
        });
        const json: TaskUpdateResponse = await res.json();
        if (!json.ok) throw new Error(json.error);

        // 2) Replace with the authoritative server task.
        pendingRef.current.delete(id);
        setTasks((list) => list.map((t) => (t.id === id ? json.task : t)));
        toast({ type: "success", message: "Task updated" });
      } catch (err) {
        // 3) Roll back to the pre-edit values.
        pendingRef.current.delete(id);
        setTasks((list) => list.map((t) => (t.id === id ? { ...t, ...snapshot } : t)));
        toast({
          type: "error",
          message: err instanceof Error ? err.message : "Couldn't update task",
        });
      }
    },
    [toast],
  );

  // Auto-refresh loop (pauses when hidden, refetches on return).
  useEffect(() => {
    const intervalMs = Math.max(5, refreshIntervalSeconds) * 1000;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") void refresh(true);
    }, intervalMs);
    const onVisibility = () => {
      if (document.visibilityState === "visible") void refresh(true);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refresh, refreshIntervalSeconds]);

  // Keep relative timestamps fresh between fetches.
  useEffect(() => {
    const id = setInterval(() => forceTick((t) => t + 1), 15_000);
    return () => clearInterval(id);
  }, []);

  // Global analytics (all tasks).
  const stats = useMemo(() => calculateDashboardStats(tasks), [tasks]);
  const statusData = useMemo(() => statusChartData(stats.byStatus), [stats.byStatus]);
  const priorityData = useMemo(() => priorityChartData(stats.byPriority), [stats.byPriority]);
  const options = useMemo(() => deriveFilterOptions(tasks), [tasks]);
  const deadlines = useMemo(() => upcomingDeadlines(tasks), [tasks]);
  const recents = useMemo(() => recentTasks(tasks), [tasks]);

  // Filtered view (table only).
  const filtered = useMemo(() => applyFilters(tasks, filters), [tasks, filters]);

  const updateFilters = useCallback(
    (next: Partial<TaskFilters>) => setFilters((prev) => ({ ...prev, ...next })),
    [],
  );
  const clearFilters = useCallback(() => setFilters(EMPTY_FILTERS), []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="h-1.5 w-full bg-brand-600" />

      {/* Header */}
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-white">
              <ListChecksIcon className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-xl font-bold leading-tight sm:text-2xl">Task Allocator</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {source === "mock" ? "Demo data" : "Live from Notion"} · team task analytics
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void refresh(false)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              title={`Last synced ${formatDateTime(fetchedAt)}`}
            >
              <RefreshIcon className={cx("h-3.5 w-3.5", isRefreshing && "animate-spin")} />
              <span className="hidden sm:inline">Synced {timeAgo(fetchedAt)}</span>
              <span className="sm:hidden">Refresh</span>
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {error ? (
          <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void refresh(false)}
              className="font-medium underline underline-offset-2 hover:no-underline"
            >
              Retry now
            </button>
          </div>
        ) : null}

        {tasks.length === 0 ? (
          <Card className="p-6">
            <EmptyState
              title="No tasks found"
              description="Your Notion database has no rows yet, or none are shared with the integration."
            />
          </Card>
        ) : (
          <div className="space-y-6">
            {/* KPI cards */}
            <DashboardCards stats={stats} />

            {/* Charts */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <StatusChart data={statusData} />
              <PriorityChart data={priorityData} />
              <TeamWorkload byAssignee={stats.byAssignee} />
            </div>

            {/* Table + sidebar */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <Card>
                  <Filters
                    filters={filters}
                    options={options}
                    onChange={updateFilters}
                    onClear={clearFilters}
                    resultCount={filtered.length}
                    totalCount={tasks.length}
                  />
                  <TaskTable
                    tasks={filtered}
                    statusOptions={statusOptions}
                    priorityOptions={priorityOptions}
                    onUpdateTask={handleUpdateTask}
                  />
                </Card>
              </div>
              <div className="space-y-6">
                <DeadlineList tasks={deadlines} />
                <RecentTasks tasks={recents} />
              </div>
            </div>
          </div>
        )}

        <footer className="mt-10 border-t border-slate-200 pt-6 text-center text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
          {source === "mock" ? "Showing demo data" : "Live data from your Notion Task Allocator"} ·
          auto-refreshes every {refreshIntervalSeconds}s
        </footer>
      </main>
    </div>
  );
}
