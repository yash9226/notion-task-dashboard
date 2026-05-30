import type {
  ChartDatum,
  DashboardStats,
  StatGroup,
  Task,
  TaskFilters,
} from "@/types/tasks";

/**
 * Pure, dependency-free analytics helpers.
 *
 * These run identically on the server and the client, so the dashboard can
 * recompute stats in the browser as filters change without another round-trip.
 */

const UNASSIGNED = "Unassigned";

/** Treat any "completed"/"done" status as complete (case-insensitive). */
export function isCompleted(status: string): boolean {
  return /complete|done|finished/i.test(status);
}

/** Start of "today" in local time — used for deadline comparisons. */
function startOfToday(): number {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Days from today to a date (negative = past). null if no/invalid date. */
export function daysFromToday(iso: string | null): number | null {
  if (!iso) return null;
  const due = new Date(iso);
  if (Number.isNaN(due.getTime())) return null;
  due.setHours(0, 0, 0, 0);
  return Math.round((due.getTime() - startOfToday()) / 86_400_000);
}

/** Is the task overdue? (past due date and not completed) */
export function isOverdue(task: Task): boolean {
  if (isCompleted(task.status)) return false;
  const days = daysFromToday(task.dueDate);
  return days !== null && days < 0;
}

/** Is the task due within the next `within` days (and not completed)? */
export function isDueSoon(task: Task, within = 7): boolean {
  if (isCompleted(task.status)) return false;
  const days = daysFromToday(task.dueDate);
  return days !== null && days >= 0 && days <= within;
}

/** Generic "group by a key extractor and count" returning sorted StatGroups. */
function countBy(tasks: Task[], keyOf: (t: Task) => string[]): StatGroup[] {
  const counts = new Map<string, number>();
  for (const task of tasks) {
    for (const key of keyOf(task)) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count);
}

/** Group tasks by status (utility #13). */
export function groupTasksByStatus(tasks: Task[]): StatGroup[] {
  return countBy(tasks, (t) => [t.status || "No status"]);
}

/** Group tasks by priority (utility #13). */
export function groupTasksByPriority(tasks: Task[]): StatGroup[] {
  return countBy(tasks, (t) => [t.priority || "No priority"]);
}

/** Group tasks by assignee, bucketing empty assignees as "Unassigned". */
export function groupTasksByAssignee(tasks: Task[]): StatGroup[] {
  return countBy(tasks, (t) => (t.assignees.length ? t.assignees : [UNASSIGNED]));
}

/** Compute all headline dashboard stats from a set of tasks (utility #13). */
export function calculateDashboardStats(tasks: Task[]): DashboardStats {
  const total = tasks.length;
  const completed = tasks.filter((t) => isCompleted(t.status)).length;
  const inProgress = tasks.filter((t) => /progress|doing|active/i.test(t.status)).length;
  const overdue = tasks.filter(isOverdue).length;
  const dueSoon = tasks.filter((t) => isDueSoon(t)).length;
  const unscheduled = tasks.filter((t) => !t.dueDate).length;

  return {
    total,
    completed,
    inProgress,
    overdue,
    dueSoon,
    unscheduled,
    byStatus: groupTasksByStatus(tasks),
    byPriority: groupTasksByPriority(tasks),
    byAssignee: groupTasksByAssignee(tasks),
    completionRate: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}

// --------------------------------------------------------------------------
// Colors (hex, for SVG/CSS charts)
// --------------------------------------------------------------------------

const FALLBACK_PALETTE = ["#6366f1", "#0ea5e9", "#14b8a6", "#f59e0b", "#ec4899", "#8b5cf6"];

function paletteFor(label: string): string {
  let hash = 0;
  for (let i = 0; i < label.length; i++) hash = (hash * 31 + label.charCodeAt(i)) >>> 0;
  return FALLBACK_PALETTE[hash % FALLBACK_PALETTE.length];
}

/** Resolve a hex color for a status (used by charts). */
export function statusColor(status: string): string {
  const s = status.toLowerCase();
  if (/complete|done|finished/.test(s)) return "#10b981"; // emerald
  if (/progress|doing|active/.test(s)) return "#3b82f6"; // blue
  if (/block|hold|stuck/.test(s)) return "#ef4444"; // red
  if (/not started|todo|to do|backlog|new/.test(s)) return "#94a3b8"; // slate
  if (/review/.test(s)) return "#8b5cf6"; // violet
  return paletteFor(status);
}

/** Resolve a hex color for a priority (used by charts). */
export function priorityColor(priority: string): string {
  const p = priority.toLowerCase();
  if (/high|urgent|critical|p0|p1/.test(p)) return "#ef4444"; // red
  if (/med|normal|p2/.test(p)) return "#f59e0b"; // amber
  if (/low|p3|p4/.test(p)) return "#10b981"; // emerald
  return paletteFor(priority);
}

/** Build chart data for statuses. */
export function statusChartData(groups: StatGroup[]): ChartDatum[] {
  return groups.map((g) => ({ label: g.key, value: g.count, color: statusColor(g.key) }));
}

/** Build chart data for priorities, ordered High → Medium → Low when present. */
export function priorityChartData(groups: StatGroup[]): ChartDatum[] {
  const order = ["high", "medium", "low"];
  return [...groups]
    .sort((a, b) => {
      const ai = order.indexOf(a.key.toLowerCase());
      const bi = order.indexOf(b.key.toLowerCase());
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    })
    .map((g) => ({ label: g.key, value: g.count, color: priorityColor(g.key) }));
}

// --------------------------------------------------------------------------
// Selections (deadlines, recent)
// --------------------------------------------------------------------------

/** Upcoming + overdue tasks (not completed), soonest first. */
export function upcomingDeadlines(tasks: Task[], limit = 6): Task[] {
  return tasks
    .filter((t) => t.dueDate && !isCompleted(t.status))
    .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
    .slice(0, limit);
}

/** Most recently edited tasks, newest first. */
export function recentTasks(tasks: Task[], limit = 5): Task[] {
  return [...tasks]
    .sort((a, b) => new Date(b.lastEdited).getTime() - new Date(a.lastEdited).getTime())
    .slice(0, limit);
}

// --------------------------------------------------------------------------
// Filtering
// --------------------------------------------------------------------------

/** Distinct, sorted filter option lists derived from the full task set. */
export function deriveFilterOptions(tasks: Task[]): {
  assignees: string[];
  statuses: string[];
  priorities: string[];
} {
  const assignees = new Set<string>();
  const statuses = new Set<string>();
  const priorities = new Set<string>();
  let hasUnassigned = false;

  for (const t of tasks) {
    if (t.assignees.length === 0) hasUnassigned = true;
    t.assignees.forEach((a) => assignees.add(a));
    if (t.status) statuses.add(t.status);
    if (t.priority) priorities.add(t.priority);
  }

  const assigneeList = [...assignees].sort();
  if (hasUnassigned) assigneeList.push(UNASSIGNED);

  return {
    assignees: assigneeList,
    statuses: [...statuses].sort(),
    priorities: [...priorities].sort(),
  };
}

/** Apply the active filters to a task list. */
export function applyFilters(tasks: Task[], filters: TaskFilters): Task[] {
  const query = filters.query.trim().toLowerCase();

  return tasks.filter((t) => {
    if (filters.status && t.status !== filters.status) return false;
    if (filters.priority && t.priority !== filters.priority) return false;
    if (filters.assignee) {
      if (filters.assignee === UNASSIGNED) {
        if (t.assignees.length > 0) return false;
      } else if (!t.assignees.includes(filters.assignee)) {
        return false;
      }
    }
    if (query && !t.name.toLowerCase().includes(query)) return false;
    return true;
  });
}

export const UNASSIGNED_LABEL = UNASSIGNED;
