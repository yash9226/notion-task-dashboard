/**
 * Shared domain types for the client dashboard.
 *
 * These types describe the *normalized* shape of project data that the rest of
 * the app consumes. The Notion-specific mapping (Notion property -> these
 * fields) lives in `lib/notion.ts`, so the UI never has to know about Notion's
 * verbose property structure.
 */

/** Known project statuses. Falls back to a free-form string for custom values. */
export type ProjectStatus =
  | "Not Started"
  | "Planning"
  | "In Progress"
  | "On Hold"
  | "In Review"
  | "Completed"
  | "Cancelled"
  | (string & {}); // allow arbitrary Notion status names while keeping autocomplete

/** A single project milestone (bonus: milestone tracking). */
export interface Milestone {
  id: string;
  title: string;
  /** ISO date string, or null if no date is set. */
  date: string | null;
  completed: boolean;
}

/** An entry in the activity / timeline feed. */
export interface ActivityItem {
  id: string;
  title: string;
  description?: string;
  /** ISO timestamp. */
  timestamp: string;
  type: "update" | "status" | "milestone" | "note" | "created";
}

/** Optional per-client branding (bonus: client branding/logo support). */
export interface Branding {
  companyName?: string | null;
  logoUrl?: string | null;
  /** Hex accent color, e.g. "#4f46e5". */
  accentColor?: string | null;
}

/**
 * Normalized project record. This is what the API returns and what every
 * component renders from.
 */
export interface ProjectData {
  id: string;
  projectName: string;
  clientName: string;
  status: ProjectStatus;
  /** Completion percentage, clamped 0-100. */
  progress: number;
  team: string[];
  /** ISO date string or null. */
  deadline: string | null;
  /** ISO timestamp of the last Notion edit. */
  lastUpdated: string;
  notes: string;
  /** The secret token used to reach this project's dashboard. */
  clientToken: string;
  milestones: Milestone[];
  activity: ActivityItem[];
  branding?: Branding;
}

/** Where the served data came from. Useful for debugging / UI hints. */
export type DataSource = "notion" | "mock";

/** Successful API payload. */
export interface ApiSuccess {
  ok: true;
  data: ProjectData;
  source: DataSource;
  /** ISO timestamp of when the server produced this response. */
  fetchedAt: string;
}

/** Error API payload. `code` is a stable, machine-readable identifier. */
export interface ApiError {
  ok: false;
  code: "INVALID_TOKEN" | "NOT_FOUND" | "CONFIG_ERROR" | "UPSTREAM_ERROR";
  error: string;
}

export type ApiResponse = ApiSuccess | ApiError;
