import "server-only";

import { Client, isFullPage } from "@notionhq/client";
import type { PageObjectResponse } from "@notionhq/client/build/src/api-endpoints";

import type { ActivityItem, DataSource, Milestone, ProjectData } from "@/types";
import { getMockProjectByToken } from "@/lib/mock-data";
import { clamp } from "@/lib/utils";

/**
 * `import "server-only"` above is a hard guarantee: if any of this module is
 * ever imported into a Client Component, the build fails. This is the key
 * security boundary — the Notion API key lives here and must never ship to the
 * browser.
 */

/** The Notion property that stores each client's secret token. */
const TOKEN_PROPERTY = "Client Token";

/** Result of resolving a token, including where the data came from. */
export interface ResolvedProject {
  project: ProjectData;
  source: DataSource;
}

/** Thrown when the integration is misconfigured (missing env vars, etc.). */
export class NotionConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotionConfigError";
  }
}

type NotionProps = PageObjectResponse["properties"];
type NotionProp = NotionProps[string];

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

/**
 * Whether to serve built-in mock data. True when explicitly requested, or
 * automatically when Notion credentials are absent (so the app runs out of the
 * box with zero setup).
 */
export function isUsingMockData(): boolean {
  if (process.env.USE_MOCK_DATA === "true") return true;
  return !process.env.NOTION_API_KEY || !process.env.NOTION_DATABASE_ID;
}

let cachedClient: Client | null = null;

/** Lazily construct a singleton Notion client. */
function getNotionClient(): Client {
  const apiKey = process.env.NOTION_API_KEY;
  if (!apiKey) {
    throw new NotionConfigError("NOTION_API_KEY environment variable is not set.");
  }
  if (!cachedClient) {
    cachedClient = new Client({ auth: apiKey });
  }
  return cachedClient;
}

function getDatabaseId(): string {
  const id = process.env.NOTION_DATABASE_ID;
  if (!id) {
    throw new NotionConfigError("NOTION_DATABASE_ID environment variable is not set.");
  }
  return id;
}

// ---------------------------------------------------------------------------
// Property readers — tolerant of differing Notion property types / names
// ---------------------------------------------------------------------------

/** Find a property by trying several candidate names, case-insensitively. */
function findProp(props: NotionProps, candidates: string[]): NotionProp | undefined {
  for (const name of candidates) {
    if (props[name]) return props[name];
  }
  const lowered = candidates.map((c) => c.toLowerCase());
  for (const [key, value] of Object.entries(props)) {
    if (lowered.includes(key.toLowerCase())) return value;
  }
  return undefined;
}

function readTitle(prop: NotionProp | undefined): string {
  if (prop?.type === "title") return prop.title.map((t) => t.plain_text).join("").trim();
  return "";
}

function readText(prop: NotionProp | undefined): string {
  if (!prop) return "";
  if (prop.type === "rich_text") return prop.rich_text.map((t) => t.plain_text).join("").trim();
  if (prop.type === "title") return prop.title.map((t) => t.plain_text).join("").trim();
  if (prop.type === "select") return prop.select?.name ?? "";
  if (prop.type === "formula" && prop.formula.type === "string") return prop.formula.string ?? "";
  return "";
}

function readNumber(prop: NotionProp | undefined): number | null {
  if (prop?.type === "number") return prop.number;
  if (prop?.type === "formula" && prop.formula.type === "number") return prop.formula.number;
  return null;
}

function readStatusOrSelect(prop: NotionProp | undefined): string {
  if (prop?.type === "status") return prop.status?.name ?? "";
  if (prop?.type === "select") return prop.select?.name ?? "";
  if (prop?.type === "rich_text") return prop.rich_text.map((t) => t.plain_text).join("").trim();
  return "";
}

function readDate(prop: NotionProp | undefined): string | null {
  if (prop?.type === "date") return prop.date?.start ?? null;
  return null;
}

/** Read a team list from people / multi_select / select / comma-separated text. */
function readMembers(prop: NotionProp | undefined): string[] {
  if (!prop) return [];
  if (prop.type === "multi_select") return prop.multi_select.map((s) => s.name);
  if (prop.type === "select") return prop.select ? [prop.select.name] : [];
  if (prop.type === "people") {
    return prop.people.map((p) => ("name" in p && p.name ? p.name : "Team member"));
  }
  if (prop.type === "rich_text") {
    const text = prop.rich_text.map((t) => t.plain_text).join("");
    return text
      ? text.split(/[,\n]/).map((s) => s.trim()).filter(Boolean)
      : [];
  }
  return [];
}

/** Read a logo URL from a files property or a url property. */
function readFileOrUrl(prop: NotionProp | undefined): string | null {
  if (!prop) return null;
  if (prop.type === "url") return prop.url;
  if (prop.type === "files" && prop.files.length > 0) {
    const file = prop.files[0];
    if (file.type === "external") return file.external.url;
    if (file.type === "file") return file.file.url;
  }
  return null;
}

/** Extract the client token regardless of how the property is configured. */
function readToken(props: NotionProps): string {
  const prop = props[TOKEN_PROPERTY] ?? findProp(props, [TOKEN_PROPERTY, "Token", "Access Token"]);
  if (!prop) return "";
  switch (prop.type) {
    case "rich_text":
      return prop.rich_text.map((t) => t.plain_text).join("").trim();
    case "title":
      return prop.title.map((t) => t.plain_text).join("").trim();
    case "formula":
      return prop.formula.type === "string" ? (prop.formula.string ?? "").trim() : "";
    case "unique_id":
      return prop.unique_id.number != null ? String(prop.unique_id.number) : "";
    default:
      return "";
  }
}

/**
 * Parse an optional "Milestones" rich-text property (bonus: milestone tracking).
 * Expected one milestone per line, e.g.:
 *   [x] Discovery | 2026-05-01
 *   [ ] Launch | 2026-06-15
 * The checkbox and date are both optional.
 */
function parseMilestones(text: string): Milestone[] {
  if (!text) return [];
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const completed = /^\[x\]/i.test(line);
      const body = line.replace(/^\[[x\s]\]\s*/i, "");
      const [titlePart, datePart] = body.split("|").map((s) => s.trim());
      const date = datePart && !Number.isNaN(new Date(datePart).getTime()) ? datePart : null;
      return {
        id: `ms-${index}`,
        title: titlePart || `Milestone ${index + 1}`,
        date,
        completed,
      } satisfies Milestone;
    });
}

/**
 * Build a lightweight activity feed from the data Notion gives us. The base
 * schema has no dedicated activity log, so we synthesize sensible entries from
 * the last edit, status, and completed milestones.
 */
function synthesizeActivity(project: Omit<ProjectData, "activity">): ActivityItem[] {
  const items: ActivityItem[] = [
    {
      id: "act-updated",
      title: "Project updated in Notion",
      description: `Now ${project.progress}% complete`,
      timestamp: project.lastUpdated,
      type: "update",
    },
    {
      id: "act-status",
      title: `Status: ${project.status}`,
      timestamp: project.lastUpdated,
      type: "status",
    },
  ];

  for (const ms of project.milestones) {
    if (ms.completed && ms.date) {
      items.push({
        id: `act-${ms.id}`,
        title: `Milestone reached: ${ms.title}`,
        timestamp: ms.date,
        type: "milestone",
      });
    }
  }

  // Most recent first.
  return items.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );
}

/** Map a raw Notion page into our normalized ProjectData shape. */
function mapPageToProject(page: PageObjectResponse): ProjectData {
  const props = page.properties;

  const projectName =
    readTitle(findProp(props, ["Project Name", "Name", "Project"])) || "Untitled Project";
  const clientName = readText(findProp(props, ["Client Name", "Client", "Customer"]));
  const status = readStatusOrSelect(findProp(props, ["Status", "Stage"])) || "Not Started";

  // Notion "number" props formatted as percent often store 0-1; normalize to 0-100.
  let progress = readNumber(findProp(props, [
    "Progress Percentage",
    "Progress",
    "Completion",
    "% Complete",
  ])) ?? 0;
  if (progress > 0 && progress <= 1) progress = progress * 100;
  progress = clamp(Math.round(progress));

  const team = readMembers(findProp(props, ["Assigned Team", "Team", "Assignee", "Owner"]));
  const deadline = readDate(findProp(props, ["Deadline", "Due Date", "Due"]));
  const lastUpdated =
    readDate(findProp(props, ["Last Updated", "Updated"])) ?? page.last_edited_time;
  const notes = readText(findProp(props, ["Notes", "Description", "Details"]));
  const clientToken = readToken(props);
  const milestones = parseMilestones(readText(findProp(props, ["Milestones"])));

  const branding = {
    companyName: readText(findProp(props, ["Company Name"])) || clientName || null,
    logoUrl: readFileOrUrl(findProp(props, ["Logo", "Client Logo"])),
    accentColor: readStatusOrSelect(findProp(props, ["Accent Color", "Brand Color"])) || null,
  };

  const base = {
    id: page.id,
    projectName,
    clientName,
    status,
    progress,
    team,
    deadline,
    lastUpdated,
    notes,
    clientToken,
    milestones,
    branding,
  };

  return { ...base, activity: synthesizeActivity(base) };
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

/**
 * Fast path: ask Notion to filter by the token property server-side. Returns
 * null (rather than throwing) if the property isn't a rich_text — we fall back
 * to a full scan in that case.
 */
async function findPageByTokenFiltered(
  notion: Client,
  databaseId: string,
  token: string,
): Promise<PageObjectResponse | null> {
  try {
    const res = await notion.databases.query({
      database_id: databaseId,
      filter: { property: TOKEN_PROPERTY, rich_text: { equals: token } },
      page_size: 1,
    });
    return res.results.find(isFullPage) ?? null;
  } catch {
    return null;
  }
}

/** Fallback: page through the whole database and match the token in JS. */
async function findPageByTokenScan(
  notion: Client,
  databaseId: string,
  token: string,
): Promise<PageObjectResponse | null> {
  let cursor: string | undefined;
  do {
    const res = await notion.databases.query({
      database_id: databaseId,
      start_cursor: cursor,
      page_size: 100,
    });
    for (const result of res.results) {
      if (isFullPage(result) && readToken(result.properties) === token) {
        return result;
      }
    }
    cursor = res.has_more ? (res.next_cursor ?? undefined) : undefined;
  } while (cursor);
  return null;
}

/**
 * Resolve a client token to a single project.
 *
 * Security: the only way a client can reach data is by presenting a token that
 * matches the `Client Token` of exactly one row. There is no listing endpoint
 * and no way to enumerate other clients' data.
 *
 * @returns the project + its source, or null if the token matches nothing.
 */
export async function getProjectByToken(token: string): Promise<ResolvedProject | null> {
  // Mock mode (explicit flag or missing credentials).
  if (isUsingMockData()) {
    const project = getMockProjectByToken(token);
    return project ? { project, source: "mock" } : null;
  }

  const notion = getNotionClient();
  const databaseId = getDatabaseId();

  const page =
    (await findPageByTokenFiltered(notion, databaseId, token)) ??
    (await findPageByTokenScan(notion, databaseId, token));

  if (!page) return null;
  return { project: mapPageToProject(page), source: "notion" };
}
