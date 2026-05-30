/**
 * Domain types for the Task Allocator analytics dashboard.
 *
 * `Task` is the normalized shape the whole app renders from. The Notion-specific
 * mapping lives in `lib/notion-tasks.ts`; everything else (stats, charts, table,
 * filters) consumes these clean types only.
 */

/** Status values come from a Notion "status" property and are open-ended. */
export type TaskStatus = "Not Started" | "In Progress" | "Blocked" | "Completed" | (string & {});

/** Priority values come from a Notion "select" property. */
export type TaskPriority = "High" | "Medium" | "Low" | (string & {});

/** A single normalized task. */
export interface Task {
  id: string;
  name: string;
  /** People assigned. Empty array = unassigned. */
  assignees: string[];
  /** Free-text "Assigned By" (bonus field present in the database). */
  assignedBy: string;
  status: TaskStatus;
  priority: TaskPriority;
  /** ISO date (YYYY-MM-DD or full ISO) or null when no due date is set. */
  dueDate: string | null;
  description: string;
  notes: string;
  /** External link from the "Link" url property, or null. */
  link: string | null;
  /** ISO timestamp of the last Notion edit. */
  lastEdited: string;
  /** Canonical Notion page URL (opens the task in Notion). */
  notionUrl: string;
}

/** A {label, count} pair used for grouped breakdowns. */
export interface StatGroup {
  key: string;
  count: number;
}

/** Headline analytics derived from a set of tasks. */
export interface DashboardStats {
  total: number;
  completed: number;
  inProgress: number;
  overdue: number;
  /** Due within the next 7 days and not yet completed. */
  dueSoon: number;
  /** Tasks with no due date. */
  unscheduled: number;
  byStatus: StatGroup[];
  byPriority: StatGroup[];
  byAssignee: StatGroup[];
  /** Percentage 0-100 of tasks completed. */
  completionRate: number;
}

/** A single datum for a chart, including a resolved hex color. */
export interface ChartDatum {
  label: string;
  value: number;
  color: string;
}

/** Active dashboard filters (applied to the task table). */
export interface TaskFilters {
  assignee: string; // "" = all; "Unassigned" is a special value
  status: string; // "" = all
  priority: string; // "" = all
  query: string; // free-text search on task name
}

// --------------------------------------------------------------------------
// API contract for GET /api/tasks
// --------------------------------------------------------------------------

export type TaskDataSource = "notion" | "mock";

export interface TasksApiSuccess {
  ok: true;
  tasks: Task[];
  source: TaskDataSource;
  /** Allowed status option names (from the Notion schema) — drives edit dropdowns. */
  statusOptions: string[];
  /** Allowed priority option names (from the Notion schema). */
  priorityOptions: string[];
  /** ISO timestamp of when the server produced this response. */
  fetchedAt: string;
}

export interface TasksApiError {
  ok: false;
  code: "CONFIG_ERROR" | "INVALID_DATABASE" | "RATE_LIMITED" | "UPSTREAM_ERROR";
  error: string;
}

export type TasksApiResponse = TasksApiSuccess | TasksApiError;

// --------------------------------------------------------------------------
// API contract for PATCH /api/tasks/[id]
// --------------------------------------------------------------------------

/** The editable fields a client may PATCH. Both optional; at least one required. */
export interface TaskUpdateInput {
  status?: string;
  priority?: string;
}

export interface TaskUpdateSuccess {
  ok: true;
  task: Task;
}

export interface TaskUpdateError {
  ok: false;
  code:
    | "INVALID_ID"
    | "VALIDATION_ERROR"
    | "NOT_FOUND"
    | "CONFIG_ERROR"
    | "INVALID_DATABASE"
    | "RATE_LIMITED"
    | "UPSTREAM_ERROR";
  error: string;
}

export type TaskUpdateResponse = TaskUpdateSuccess | TaskUpdateError;
