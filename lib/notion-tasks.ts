import "server-only";

import { Client, isFullPage, isNotionClientError, APIErrorCode } from "@notionhq/client";
import type {
  PageObjectResponse,
  UpdatePageParameters,
} from "@notionhq/client/build/src/api-endpoints";
import { unstable_cache } from "next/cache";

import type { Task, TaskDataSource, TaskUpdateInput } from "@/types/tasks";
import { MOCK_TASKS } from "@/lib/mock-tasks";

/** Allowed option names used in mock mode (mirrors a typical Task Allocator). */
const MOCK_STATUS_OPTIONS = ["Not Started", "In Progress", "Blocked", "Completed"];
const MOCK_PRIORITY_OPTIONS = ["High", "Medium", "Low"];

/**
 * Server-only Notion access for the Task Allocator database.
 *
 * `import "server-only"` guarantees the Notion API key can never be bundled
 * into client code — if this module is ever imported by a Client Component the
 * build fails.
 */

type NotionProps = PageObjectResponse["properties"];
type NotionProp = NotionProps[string];

/** How long the server caches a Notion fetch (seconds). Keeps us well under
 *  Notion's ~3 req/s limit even with many concurrent dashboard pollers. */
const CACHE_TTL_SECONDS = 20;

// --------------------------------------------------------------------------
// Errors
// --------------------------------------------------------------------------

export class NotionConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotionConfigError";
  }
}

/** Thrown for bad client input (invalid id / disallowed status or priority). */
export class TaskValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TaskValidationError";
  }
}

export interface MappedError {
  code: "CONFIG_ERROR" | "INVALID_DATABASE" | "RATE_LIMITED" | "UPSTREAM_ERROR";
  status: number;
  message: string;
}

/** Map any thrown error into a stable {code, status, message} for the UI/API. */
export function mapNotionError(error: unknown): MappedError {
  if (error instanceof NotionConfigError) {
    return { code: "CONFIG_ERROR", status: 500, message: error.message };
  }
  if (isNotionClientError(error)) {
    // `code` exists on APIResponseError; narrow defensively.
    const code = "code" in error ? error.code : undefined;
    switch (code) {
      case APIErrorCode.Unauthorized:
        return {
          code: "CONFIG_ERROR",
          status: 401,
          message: "Notion rejected the API key. Check NOTION_API_KEY.",
        };
      case APIErrorCode.ObjectNotFound:
        return {
          code: "INVALID_DATABASE",
          status: 404,
          message:
            "Notion resource not found. Check the ID and that it's shared with your integration.",
        };
      case APIErrorCode.ValidationError:
        return {
          code: "INVALID_DATABASE",
          status: 400,
          message: "Invalid database ID. Check NOTION_DATABASE_ID.",
        };
      case APIErrorCode.RateLimited:
        return {
          code: "RATE_LIMITED",
          status: 429,
          message: "Notion rate limit hit. Please retry shortly.",
        };
      default:
        return { code: "UPSTREAM_ERROR", status: 502, message: "Notion request failed." };
    }
  }
  return { code: "UPSTREAM_ERROR", status: 502, message: "Unexpected error loading tasks." };
}

// --------------------------------------------------------------------------
// Configuration
// --------------------------------------------------------------------------

/** Mock when explicitly requested, or automatically when creds are missing. */
export function isUsingMockTasks(): boolean {
  if (process.env.USE_MOCK_DATA === "true") return true;
  return !process.env.NOTION_API_KEY || !process.env.NOTION_DATABASE_ID;
}

let cachedClient: Client | null = null;

function getNotionClient(): Client {
  const apiKey = process.env.NOTION_API_KEY;
  if (!apiKey) throw new NotionConfigError("NOTION_API_KEY environment variable is not set.");
  if (!cachedClient) cachedClient = new Client({ auth: apiKey });
  return cachedClient;
}

function getDatabaseId(): string {
  const id = process.env.NOTION_DATABASE_ID;
  if (!id) throw new NotionConfigError("NOTION_DATABASE_ID environment variable is not set.");
  return id;
}

/** Validate a Notion page id (32 hex chars, with or without dashes). */
export function isValidNotionId(id: unknown): id is string {
  if (typeof id !== "string") return false;
  const NO_DASH = /^[0-9a-f]{32}$/i;
  const DASHED = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return NO_DASH.test(id) || DASHED.test(id);
}

// --------------------------------------------------------------------------
// Schema (allowed option names + property name/type) — cached
// --------------------------------------------------------------------------

/** Describes a status/select property: its name, type, and allowed options. */
export interface OptionProperty {
  name: string;
  type: "status" | "select";
  options: string[];
}

export interface TaskSchema {
  status: OptionProperty | null;
  priority: OptionProperty | null;
}

type DatabaseProps = Awaited<ReturnType<Client["databases"]["retrieve"]>> extends {
  properties: infer P;
}
  ? P
  : never;

/** Find a status/select property by candidate names and read its options. */
function findOptionProperty(props: DatabaseProps, candidates: string[]): OptionProperty | null {
  const lowered = candidates.map((c) => c.toLowerCase());
  for (const [name, prop] of Object.entries(props)) {
    if (!lowered.includes(name.toLowerCase())) continue;
    if (prop.type === "status") {
      return { name, type: "status", options: prop.status.options.map((o) => o.name) };
    }
    if (prop.type === "select") {
      return { name, type: "select", options: prop.select.options.map((o) => o.name) };
    }
  }
  return null;
}

const getCachedSchema = unstable_cache(
  async (): Promise<TaskSchema> => {
    const notion = getNotionClient();
    const db = await notion.databases.retrieve({ database_id: getDatabaseId() });
    const props = db.properties as DatabaseProps;
    return {
      status: findOptionProperty(props, ["Status", "Stage"]),
      priority: findOptionProperty(props, ["Priority", "Urgency"]),
    };
  },
  ["notion-task-schema"],
  { revalidate: 300, tags: ["task-schema"] },
);

/** Allowed status/priority options + their property names and types. */
export async function getDatabaseSchema(): Promise<TaskSchema> {
  if (isUsingMockTasks()) {
    return {
      status: { name: "Status", type: "status", options: MOCK_STATUS_OPTIONS },
      priority: { name: "Priority", type: "select", options: MOCK_PRIORITY_OPTIONS },
    };
  }
  return getCachedSchema();
}

/** Resolve user input to a canonical option name (case-insensitive), or throw. */
function resolveOption(value: string, options: string[], field: string): string {
  const match = options.find((o) => o.toLowerCase() === value.trim().toLowerCase());
  if (!match) {
    throw new TaskValidationError(
      `Invalid ${field} "${value}". Allowed: ${options.join(", ") || "(none configured)"}.`,
    );
  }
  return match;
}

// --------------------------------------------------------------------------
// Property readers — every one tolerates missing/empty/wrong-typed values
// --------------------------------------------------------------------------

function findProp(props: NotionProps, candidates: string[]): NotionProp | undefined {
  for (const name of candidates) if (props[name]) return props[name];
  const lowered = candidates.map((c) => c.toLowerCase());
  for (const [key, value] of Object.entries(props)) {
    if (lowered.includes(key.toLowerCase())) return value;
  }
  return undefined;
}

function readText(prop: NotionProp | undefined): string {
  if (!prop) return "";
  if (prop.type === "title") return prop.title.map((t) => t.plain_text).join("").trim();
  if (prop.type === "rich_text") return prop.rich_text.map((t) => t.plain_text).join("").trim();
  if (prop.type === "select") return prop.select?.name ?? "";
  if (prop.type === "status") return prop.status?.name ?? "";
  return "";
}

/** Safe status/select reader (returns "" when empty). */
function readChoice(prop: NotionProp | undefined): string {
  if (!prop) return "";
  if (prop.type === "status") return prop.status?.name ?? "";
  if (prop.type === "select") return prop.select?.name ?? "";
  if (prop.type === "rich_text") return prop.rich_text.map((t) => t.plain_text).join("").trim();
  return "";
}

/** Safe date reader → ISO string or null (handles empty dates). */
function readDate(prop: NotionProp | undefined): string | null {
  if (prop?.type === "date") return prop.date?.start ?? null;
  return null;
}

/** Safe URL reader (handles url + rich_text + missing). */
function readUrl(prop: NotionProp | undefined): string | null {
  if (!prop) return null;
  if (prop.type === "url") return prop.url || null;
  if (prop.type === "rich_text") {
    const text = prop.rich_text.map((t) => t.plain_text).join("").trim();
    return text || null;
  }
  return null;
}

/** Safe people/assignee reader — handles empty people, multi_select, and text. */
function readAssignees(prop: NotionProp | undefined): string[] {
  if (!prop) return [];
  if (prop.type === "people") {
    return prop.people
      .map((p) => ("name" in p && p.name ? p.name : "Unknown member"))
      .filter(Boolean);
  }
  if (prop.type === "multi_select") return prop.multi_select.map((s) => s.name);
  if (prop.type === "select") return prop.select ? [prop.select.name] : [];
  if (prop.type === "rich_text") {
    const text = prop.rich_text.map((t) => t.plain_text).join("");
    return text ? text.split(/[,\n]/).map((s) => s.trim()).filter(Boolean) : [];
  }
  return [];
}

// --------------------------------------------------------------------------
// Mapping (utility #13: mapNotionTask)
// --------------------------------------------------------------------------

/**
 * Map a raw Notion page into our normalized `Task`. Accepts the documented
 * field names plus common aliases, and never throws on missing/empty values.
 */
export function mapNotionTask(page: PageObjectResponse): Task {
  const p = page.properties;

  return {
    id: page.id,
    name: readText(findProp(p, ["Task name", "Name", "Task", "Title"])) || "Untitled task",
    assignees: readAssignees(findProp(p, ["Assigned to", "Assignee", "Owner", "Assigned"])),
    assignedBy: readText(findProp(p, ["Assigned By", "Assigned by", "Created by"])),
    status: readChoice(findProp(p, ["Status", "Stage"])) || "No status",
    priority: readChoice(findProp(p, ["Priority", "Urgency"])) || "No priority",
    dueDate: readDate(findProp(p, ["Due date", "Due", "Deadline", "Due Date"])),
    description: readText(findProp(p, ["Description", "Details"])),
    notes: readText(findProp(p, ["Notes", "Note", "Comments"])),
    link: readUrl(findProp(p, ["Link", "URL", "Url"])),
    lastEdited: page.last_edited_time,
    notionUrl: page.url,
  };
}

// --------------------------------------------------------------------------
// Fetching (with server-side caching/revalidation — requirement #11)
// --------------------------------------------------------------------------

/** Page through the entire database and map each full page to a Task. */
async function fetchAllTasksFromNotion(): Promise<Task[]> {
  const notion = getNotionClient();
  const databaseId = getDatabaseId();

  const tasks: Task[] = [];
  let cursor: string | undefined;

  do {
    const res = await notion.databases.query({
      database_id: databaseId,
      start_cursor: cursor,
      page_size: 100,
      // Newest edits first so "recently updated" is meaningful even before sorting.
      sorts: [{ timestamp: "last_edited_time", direction: "descending" }],
    });
    for (const result of res.results) {
      if (isFullPage(result)) tasks.push(mapNotionTask(result));
    }
    cursor = res.has_more ? (res.next_cursor ?? undefined) : undefined;
  } while (cursor);

  return tasks;
}

/**
 * Cached wrapper. Many clients polling every 30s collapse onto one cached
 * result for `CACHE_TTL_SECONDS`, which keeps us comfortably within Notion's
 * rate limits while staying near-real-time. Cache is keyed by database id and
 * tagged "tasks" so it can be revalidated on demand if needed.
 */
const getCachedTasks = unstable_cache(
  async () => fetchAllTasksFromNotion(),
  ["notion-tasks"],
  { revalidate: CACHE_TTL_SECONDS, tags: ["tasks"] },
);

export interface ResolvedTasks {
  tasks: Task[];
  source: TaskDataSource;
  statusOptions: string[];
  priorityOptions: string[];
}

/** Public entry point: returns all tasks, the data source, and edit options. */
export async function getTasks(): Promise<ResolvedTasks> {
  if (isUsingMockTasks()) {
    return {
      tasks: MOCK_TASKS,
      source: "mock",
      statusOptions: MOCK_STATUS_OPTIONS,
      priorityOptions: MOCK_PRIORITY_OPTIONS,
    };
  }
  // Tasks + schema in parallel; schema is cached longer so this is cheap.
  const [tasks, schema] = await Promise.all([getCachedTasks(), getDatabaseSchema()]);
  return {
    tasks,
    source: "notion",
    statusOptions: schema.status?.options ?? [],
    priorityOptions: schema.priority?.options ?? [],
  };
}

// --------------------------------------------------------------------------
// Updates (requirement #13: reusable updateNotionTask)
// --------------------------------------------------------------------------

/**
 * Safely update a task's status and/or priority in Notion and return the
 * updated, normalized Task.
 *
 * - Validates the page id and that at least one field is provided.
 * - Validates each value against the database's actual allowed options.
 * - Writes the correct property shape (status vs select) based on the schema.
 * - In mock mode, mutates the in-memory dataset so demos work end-to-end.
 *
 * Throws `TaskValidationError` for bad input and Notion errors otherwise (the
 * caller maps these to HTTP status codes via `mapNotionError`).
 */
export async function updateNotionTask(id: string, updates: TaskUpdateInput): Promise<Task> {
  if (updates.status === undefined && updates.priority === undefined) {
    throw new TaskValidationError("No updatable fields provided (status or priority).");
  }

  // Mock mode: update the in-memory dataset.
  if (isUsingMockTasks()) {
    const task = MOCK_TASKS.find((t) => t.id === id);
    if (!task) throw new TaskValidationError("Task not found.");
    if (updates.status !== undefined) {
      task.status = resolveOption(updates.status, MOCK_STATUS_OPTIONS, "status");
    }
    if (updates.priority !== undefined) {
      task.priority = resolveOption(updates.priority, MOCK_PRIORITY_OPTIONS, "priority");
    }
    task.lastEdited = new Date().toISOString();
    return { ...task };
  }

  if (!isValidNotionId(id)) {
    throw new TaskValidationError("Invalid task id.");
  }

  const schema = await getDatabaseSchema();
  const properties: NonNullable<UpdatePageParameters["properties"]> = {};

  if (updates.status !== undefined) {
    if (!schema.status) throw new TaskValidationError("This database has no status property.");
    const value = resolveOption(updates.status, schema.status.options, "status");
    properties[schema.status.name] =
      schema.status.type === "status" ? { status: { name: value } } : { select: { name: value } };
  }

  if (updates.priority !== undefined) {
    if (!schema.priority) throw new TaskValidationError("This database has no priority property.");
    const value = resolveOption(updates.priority, schema.priority.options, "priority");
    properties[schema.priority.name] =
      schema.priority.type === "status" ? { status: { name: value } } : { select: { name: value } };
  }

  const notion = getNotionClient();
  const updated = await notion.pages.update({ page_id: id, properties });

  // `pages.update` returns the full page; guard + refetch defensively.
  const full = isFullPage(updated)
    ? updated
    : await notion.pages.retrieve({ page_id: id });
  if (!isFullPage(full)) throw new Error("Failed to load updated task.");

  return mapNotionTask(full);
}
