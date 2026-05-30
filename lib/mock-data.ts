import type { ProjectData } from "@/types";

/**
 * Built-in sample projects used when `USE_MOCK_DATA=true` or when no Notion
 * credentials are configured. The tokens are valid UUIDs so they pass the same
 * validation as real tokens.
 *
 * Try these locally:
 *   /client/11111111-1111-4111-8111-111111111111   (Acme Corp)
 *   /client/22222222-2222-4222-8222-222222222222   (Globex)
 *   /client/33333333-3333-4333-8333-333333333333   (Initech — completed)
 */

// Build relative ISO timestamps so the "time ago" UI always looks fresh.
const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 3600_000).toISOString();
const daysAgo = (d: number) => new Date(now - d * 86_400_000).toISOString();
const daysAhead = (d: number) => new Date(now + d * 86_400_000).toISOString();

export const MOCK_PROJECTS: ProjectData[] = [
  {
    id: "mock-acme",
    projectName: "Website Redesign & Brand Refresh",
    clientName: "Acme Corp",
    status: "In Progress",
    progress: 64,
    team: ["Sarah Chen", "Marcus Lee", "Priya Patel"],
    deadline: daysAhead(18),
    lastUpdated: hoursAgo(2),
    notes:
      "Homepage and product pages are in final design review. Awaiting client sign-off on the new color system before we move into front-end build. CMS migration scheduled for next sprint.",
    clientToken: "11111111-1111-4111-8111-111111111111",
    branding: {
      companyName: "Acme Corp",
      logoUrl: null,
      accentColor: "#4f46e5",
    },
    milestones: [
      { id: "m1", title: "Discovery & research", date: daysAgo(40), completed: true },
      { id: "m2", title: "Wireframes approved", date: daysAgo(25), completed: true },
      { id: "m3", title: "Visual design", date: daysAgo(5), completed: true },
      { id: "m4", title: "Front-end build", date: daysAhead(10), completed: false },
      { id: "m5", title: "QA & launch", date: daysAhead(18), completed: false },
    ],
    activity: [
      {
        id: "a1",
        title: "Progress updated to 64%",
        description: "Visual design milestone completed.",
        timestamp: hoursAgo(2),
        type: "update",
      },
      {
        id: "a2",
        title: "Status changed to In Progress",
        timestamp: daysAgo(2),
        type: "status",
      },
      {
        id: "a3",
        title: "Milestone reached: Visual design",
        timestamp: daysAgo(5),
        type: "milestone",
      },
      {
        id: "a4",
        title: "Note added",
        description: "Client requested a lighter accent palette.",
        timestamp: daysAgo(7),
        type: "note",
      },
    ],
  },
  {
    id: "mock-globex",
    projectName: "Mobile App MVP",
    clientName: "Globex",
    status: "Planning",
    progress: 22,
    team: ["Diego Alvarez", "Yuki Tanaka"],
    deadline: daysAhead(45),
    lastUpdated: hoursAgo(20),
    notes:
      "Finalizing the feature scope for v1. Technical architecture doc is in draft. Design kickoff scheduled for early next week.",
    clientToken: "22222222-2222-4222-8222-222222222222",
    branding: {
      companyName: "Globex",
      logoUrl: null,
      accentColor: "#0ea5e9",
    },
    milestones: [
      { id: "m1", title: "Scope & requirements", date: daysAhead(3), completed: false },
      { id: "m2", title: "Design system", date: daysAhead(14), completed: false },
      { id: "m3", title: "Core build", date: daysAhead(35), completed: false },
      { id: "m4", title: "Beta release", date: daysAhead(45), completed: false },
    ],
    activity: [
      {
        id: "a1",
        title: "Project created",
        timestamp: daysAgo(6),
        type: "created",
      },
      {
        id: "a2",
        title: "Progress updated to 22%",
        timestamp: hoursAgo(20),
        type: "update",
      },
    ],
  },
  {
    id: "mock-initech",
    projectName: "Data Warehouse Migration",
    clientName: "Initech",
    status: "Completed",
    progress: 100,
    team: ["Ade Bello", "Hannah Schmidt", "Tom Rivera", "Lin Wei"],
    deadline: daysAgo(3),
    lastUpdated: daysAgo(3),
    notes:
      "Migration completed successfully with zero downtime. All dashboards validated against the legacy system. Handover documentation delivered.",
    clientToken: "33333333-3333-4333-8333-333333333333",
    branding: {
      companyName: "Initech",
      logoUrl: null,
      accentColor: "#10b981",
    },
    milestones: [
      { id: "m1", title: "Audit legacy schema", date: daysAgo(60), completed: true },
      { id: "m2", title: "Build new pipelines", date: daysAgo(30), completed: true },
      { id: "m3", title: "Parallel run & validation", date: daysAgo(10), completed: true },
      { id: "m4", title: "Cutover & handover", date: daysAgo(3), completed: true },
    ],
    activity: [
      {
        id: "a1",
        title: "Status changed to Completed",
        description: "Final handover delivered.",
        timestamp: daysAgo(3),
        type: "status",
      },
      {
        id: "a2",
        title: "Milestone reached: Cutover & handover",
        timestamp: daysAgo(3),
        type: "milestone",
      },
      {
        id: "a3",
        title: "Progress updated to 100%",
        timestamp: daysAgo(4),
        type: "update",
      },
    ],
  },
];

/** Look up a mock project by its client token. */
export function getMockProjectByToken(token: string): ProjectData | null {
  return MOCK_PROJECTS.find((p) => p.clientToken === token) ?? null;
}
