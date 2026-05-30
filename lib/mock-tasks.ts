import type { Task } from "@/types/tasks";

/**
 * Fallback sample tasks. Used only when Notion credentials are absent (or
 * USE_MOCK_DATA=true) so the dashboard still runs for local demos and during
 * build. When NOTION_API_KEY + NOTION_DATABASE_ID are set, live data is used.
 */

const now = Date.now();
const day = 86_400_000;
const isoDay = (offset: number) => new Date(now + offset * day).toISOString().slice(0, 10);
const isoTime = (hoursAgo: number) => new Date(now - hoursAgo * 3_600_000).toISOString();

export const MOCK_TASKS: Task[] = [
  {
    id: "t1",
    name: "Implement user authentication API",
    assignees: ["Sarah Chen"],
    assignedBy: "Marcus Lee",
    status: "In Progress",
    priority: "High",
    dueDate: isoDay(4),
    description: "OAuth + email/password with refresh tokens.",
    notes: "Blocked on final schema review.",
    link: "https://example.com/specs/auth",
    lastEdited: isoTime(2),
    notionUrl: "https://www.notion.so/mock-t1",
  },
  {
    id: "t2",
    name: "Redesign landing page hero section",
    assignees: ["Priya Patel"],
    assignedBy: "Marcus Lee",
    status: "Not Started",
    priority: "Medium",
    dueDate: isoDay(9),
    description: "New hero with animated gradient.",
    notes: "",
    link: null,
    lastEdited: isoTime(26),
    notionUrl: "https://www.notion.so/mock-t2",
  },
  {
    id: "t3",
    name: "Q2 performance review meetings",
    assignees: ["Diego Alvarez", "Sarah Chen"],
    assignedBy: "Hannah Schmidt",
    status: "Completed",
    priority: "Medium",
    dueDate: isoDay(-2),
    description: "Schedule and run reviews for the team.",
    notes: "All done.",
    link: null,
    lastEdited: isoTime(50),
    notionUrl: "https://www.notion.so/mock-t3",
  },
  {
    id: "t4",
    name: "Fix payment webhook retries",
    assignees: ["Yuki Tanaka"],
    assignedBy: "Sarah Chen",
    status: "Blocked",
    priority: "High",
    dueDate: isoDay(-1),
    description: "Webhooks drop on 5xx; add idempotent retry.",
    notes: "Waiting on provider sandbox access.",
    link: "https://example.com/incident/441",
    lastEdited: isoTime(6),
    notionUrl: "https://www.notion.so/mock-t4",
  },
  {
    id: "t5",
    name: "Write onboarding documentation",
    assignees: [],
    assignedBy: "Hannah Schmidt",
    status: "Not Started",
    priority: "Low",
    dueDate: isoDay(21),
    description: "Getting-started guide for new hires.",
    notes: "",
    link: null,
    lastEdited: isoTime(70),
    notionUrl: "https://www.notion.so/mock-t5",
  },
  {
    id: "t6",
    name: "Migrate analytics events to v2 schema",
    assignees: ["Diego Alvarez"],
    assignedBy: "Marcus Lee",
    status: "In Progress",
    priority: "Low",
    dueDate: isoDay(2),
    description: "Dual-write then cut over.",
    notes: "",
    link: null,
    lastEdited: isoTime(12),
    notionUrl: "https://www.notion.so/mock-t6",
  },
];
