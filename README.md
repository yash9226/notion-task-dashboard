# Client Project Dashboard

A production-ready, full-stack **client-facing project dashboard** built with
**Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, and the
**Notion API**.

Project data is pulled live from a Notion database, so your internal team never
has to send manual status updates. Each client gets a **unique, secure,
read-only link** (`/client/<token>`) that shows **only their own project**.

> Runs out of the box with built-in demo data — no Notion account needed to try
> it. Connect Notion whenever you're ready.

---

## Table of contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Folder structure](#folder-structure)
4. [Quick start (local)](#quick-start-local)
5. [Environment variables](#environment-variables)
6. [Notion setup](#notion-setup)
7. [Notion database schema](#notion-database-schema)
8. [How tokens & security work](#how-tokens--security-work)
9. [API reference](#api-reference)
10. [Deploying to Vercel](#deploying-to-vercel)
11. [Customization](#customization)

---

## Features

- **Live Notion data** — projects fetched dynamically from your Notion database.
- **Secure per-client links** — `/client/[token]` where `token` is a UUID that
  maps to exactly one project. No login required, no data leakage between clients.
- **Read-only** — clients can view, never edit.
- **Auto-refresh every 30s** — the dashboard polls the backend so clients always
  see the latest status. Polling pauses when the tab is hidden.
- **Server-side data fetching** — the Notion API key never reaches the browser
  (enforced with `import "server-only"`).
- **Loading skeletons, empty states & error handling** throughout.
- **Fully responsive**, clean SaaS-style UI.
- **Reusable component architecture** with TypeScript types everywhere.

### Bonus features included

- **Dark mode** (system-aware, persisted, no flash on load).
- **Activity timeline / feed.**
- **Milestone tracking.**
- **Export to PDF** (native print-to-PDF, forces a clean light theme).
- **Client branding** — per-client logo + accent color.

---

## Tech stack

| Layer        | Choice                                  |
| ------------ | --------------------------------------- |
| Framework    | Next.js 15 (App Router, Server Components) |
| Language     | TypeScript (strict)                     |
| Styling      | Tailwind CSS 3                          |
| Data source  | Notion API via `@notionhq/client`       |
| Tokens       | UUID (`uuid`)                           |
| Deployment   | Vercel-ready                            |

---

## Folder structure

```
.
├── app/
│   ├── layout.tsx                 # Root layout + no-flash theme script + fonts
│   ├── page.tsx                   # Public landing page (+ demo links in mock mode)
│   ├── globals.css                # Tailwind layers + print styles
│   ├── client/
│   │   └── [token]/
│   │       ├── page.tsx           # Server Component: validate token + initial fetch
│   │       ├── loading.tsx        # Skeleton shown during fetch
│   │       ├── error.tsx          # Route error boundary (retry)
│   │       └── not-found.tsx      # Invalid / unknown token screen
│   └── api/
│       └── client/
│           └── [token]/
│               └── route.ts       # GET endpoint the browser polls (server-only)
├── components/                    # Reusable, presentational + client components
│   ├── Dashboard.tsx              # Main client shell (polling + layout)
│   ├── OverviewCards.tsx          # Status / progress / deadline / team cards
│   ├── ProgressBar.tsx
│   ├── StatusBadge.tsx
│   ├── MilestoneTracker.tsx
│   ├── Timeline.tsx               # Activity feed
│   ├── Avatars.tsx
│   ├── Card.tsx
│   ├── Skeleton.tsx               # Skeleton loaders
│   ├── EmptyState.tsx
│   ├── ErrorState.tsx
│   ├── ThemeToggle.tsx            # Dark mode toggle
│   ├── ExportButton.tsx           # Export PDF
│   └── Icons.tsx                  # Inline SVG icon set (no icon dependency)
├── lib/
│   ├── notion.ts                  # Notion client + property mapping (server-only)
│   ├── mock-data.ts               # Built-in sample projects
│   ├── token.ts                   # UUID token validation
│   └── utils.ts                   # Formatting + style helpers
├── types/
│   └── index.ts                   # Shared domain + API types
├── .env.example
├── next.config.mjs
├── tailwind.config.ts
├── postcss.config.mjs
└── tsconfig.json
```

---

## Quick start (local)

**Prerequisites:** Node.js 18.18+ (Node 20/22 recommended).

```bash
# 1. Install dependencies
npm install

# 2. (Optional) create your env file — works without it in demo mode
cp .env.example .env.local

# 3. Run the dev server
npm run dev
```

Open <http://localhost:3000>. Without any Notion credentials the app runs in
**demo mode** with sample data. Try these links:

- `/client/11111111-1111-4111-8111-111111111111` — Acme Corp (in progress)
- `/client/22222222-2222-4222-8222-222222222222` — Globex (planning)
- `/client/33333333-3333-4333-8333-333333333333` — Initech (completed)

Other useful scripts:

```bash
npm run build      # production build
npm start          # run the production build
npm run typecheck  # tsc --noEmit
npm run lint       # next lint
```

---

## Environment variables

Create `.env.local` (copy from `.env.example`):

| Variable | Required | Description |
| --- | --- | --- |
| `NOTION_API_KEY` | for live data | Internal integration secret from Notion. **Server-only.** |
| `NOTION_DATABASE_ID` | for live data | The ID of your projects database. |
| `USE_MOCK_DATA` | no | `true` forces demo data. Defaults to demo when keys are missing. |
| `NEXT_PUBLIC_REFRESH_INTERVAL_SECONDS` | no | Client poll interval. Defaults to `30`. |

> `NOTION_API_KEY` is **never** prefixed with `NEXT_PUBLIC_`, so Next.js will
> never expose it to the browser. All Notion calls happen on the server.

---

## Notion setup

1. **Create an integration** at <https://www.notion.so/my-integrations> →
   *New integration* → internal. Copy the **Internal Integration Secret** into
   `NOTION_API_KEY`.
2. **Create a database** in Notion with the [schema below](#notion-database-schema).
3. **Share the database with your integration:** open the database → top-right
   `•••` → *Connections* → *Connect to* → select your integration.
4. **Get the database ID** from its URL:
   ```
   https://www.notion.so/<workspace>/<DATABASE_ID>?v=<VIEW_ID>
                                      └──────────────┘ this 32-char value
   ```
   Put it in `NOTION_DATABASE_ID`.
5. Restart `npm run dev`. The app now reads live data.

---

## Notion database schema

Create these properties (names are matched case-insensitively, and common
aliases like `Name`, `Due Date`, `Team` also work):

| Notion property | Type | Notes |
| --- | --- | --- |
| **Project Name** | Title | The project title. |
| **Client Name** | Text | Client / company name. |
| **Status** | Status *or* Select | e.g. `Planning`, `In Progress`, `Completed`. |
| **Progress Percentage** | Number | `0–100` (also accepts `0–1` percent format). |
| **Assigned Team** | Multi-select / People / Text | Comma-separated text also works. |
| **Deadline** | Date | Project due date. |
| **Last Updated** | Date | Optional — falls back to Notion's last-edited time. |
| **Notes** | Text | Free-form notes shown to the client. |
| **Client Token** | Text | A **UUID** — this is the client's secret link key. |

### Optional (bonus features)

| Notion property | Type | Powers |
| --- | --- | --- |
| **Milestones** | Text | Milestone tracker. One per line: `[x] Discovery \| 2026-05-01` |
| **Logo** | Files / URL | Client branding logo. |
| **Accent Color** | Select / Text | Hex color, e.g. `#4f46e5`. |
| **Company Name** | Text | Overrides the displayed brand name. |

**Generating tokens:** any UUID works. Generate one per row, e.g.
`node -e "console.log(crypto.randomUUID())"`, and paste it into **Client Token**.
The client's link is then `https://your-app.com/client/<that-uuid>`.

### Example row

| Property | Value |
| --- | --- |
| Project Name | Website Redesign & Brand Refresh |
| Client Name | Acme Corp |
| Status | In Progress |
| Progress Percentage | 64 |
| Assigned Team | Sarah Chen, Marcus Lee, Priya Patel |
| Deadline | 2026-06-15 |
| Notes | Homepage in final design review… |
| Client Token | `11111111-1111-4111-8111-111111111111` |

---

## How tokens & security work

- A client reaches their dashboard **only** by presenting a token that exactly
  matches the `Client Token` of **one** database row.
- The token is **validated as a UUID** before any Notion query runs — malformed
  values are rejected with `400` and never hit the database.
- There is **no listing endpoint** and no way to enumerate other clients.
  A wrong/unknown token returns a generic `404` (it doesn't reveal whether a
  token exists).
- The **Notion API key lives server-side only** (`lib/notion.ts` starts with
  `import "server-only"`, which fails the build if it's ever imported into
  client code).
- The API route sends `Cache-Control: no-store`, so one client's response is
  never cached and served to another.

> For higher-security setups, store tokens as a **hash** in Notion and compare
> hashes, or put the dashboard behind your own auth. The token model here is the
> common "secret link" pattern (like an unguessable share URL).

---

## API reference

### `GET /api/client/[token]`

The endpoint the browser polls every ~30s. `[token]` must be a valid UUID.

**Success — `200`**

```json
{
  "ok": true,
  "source": "notion",
  "fetchedAt": "2026-05-28T10:15:30.000Z",
  "data": {
    "id": "f1a2…",
    "projectName": "Website Redesign & Brand Refresh",
    "clientName": "Acme Corp",
    "status": "In Progress",
    "progress": 64,
    "team": ["Sarah Chen", "Marcus Lee", "Priya Patel"],
    "deadline": "2026-06-15",
    "lastUpdated": "2026-05-28T08:00:00.000Z",
    "notes": "Homepage in final design review…",
    "clientToken": "11111111-1111-4111-8111-111111111111",
    "milestones": [
      { "id": "m1", "title": "Discovery & research", "date": "2026-04-18", "completed": true }
    ],
    "activity": [
      { "id": "act-updated", "title": "Project updated in Notion", "timestamp": "2026-05-28T08:00:00.000Z", "type": "update" }
    ],
    "branding": { "companyName": "Acme Corp", "logoUrl": null, "accentColor": "#4f46e5" }
  }
}
```

**Error — `400 / 404 / 500 / 502`**

```json
{ "ok": false, "code": "NOT_FOUND", "error": "No project is associated with this link." }
```

| `code` | HTTP | Meaning |
| --- | --- | --- |
| `INVALID_TOKEN` | 400 | Token is not a valid UUID. |
| `NOT_FOUND` | 404 | No project matches this token. |
| `CONFIG_ERROR` | 500 | Server missing Notion env vars. |
| `UPSTREAM_ERROR` | 502 | Notion request failed. |

---

## Deploying to Vercel

1. Push this repo to GitHub/GitLab/Bitbucket.
2. In [Vercel](https://vercel.com/new), **import the repository**. Vercel
   auto-detects Next.js — no build config needed.
3. Add **Environment Variables** (Project → Settings → Environment Variables):
   - `NOTION_API_KEY`
   - `NOTION_DATABASE_ID`
   - *(optional)* `NEXT_PUBLIC_REFRESH_INTERVAL_SECONDS`
   - Leave `USE_MOCK_DATA` unset (or `false`) for live data.
4. **Deploy.** Share each client's link: `https://<your-app>.vercel.app/client/<token>`.

> The dashboard route uses `export const dynamic = "force-dynamic"` so Vercel
> always renders fresh data instead of a build-time snapshot.

CLI alternative:

```bash
npm i -g vercel
vercel            # preview deploy
vercel --prod     # production deploy
```

---

## Customization

- **Refresh rate:** set `NEXT_PUBLIC_REFRESH_INTERVAL_SECONDS`.
- **Brand color:** edit the `brand` palette in `tailwind.config.ts`, or set a
  per-client **Accent Color** in Notion.
- **Property names:** the readers in `lib/notion.ts` accept several aliases; add
  your own there if your column names differ.
- **Status colors:** tweak `statusStyles()` in `lib/utils.ts`.

---

Built with Next.js 15 · TypeScript · Tailwind CSS · Notion API.
