"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Card, SectionCard } from "@/components/Card";
import { OverviewCards } from "@/components/OverviewCards";
import { ProgressBar } from "@/components/ProgressBar";
import { MilestoneTracker } from "@/components/MilestoneTracker";
import { Timeline } from "@/components/Timeline";
import { StatusBadge } from "@/components/StatusBadge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ExportButton } from "@/components/ExportButton";
import { EmptyState } from "@/components/EmptyState";
import { LockIcon, RefreshIcon } from "@/components/Icons";
import { cx, formatDateTime, initials, timeAgo } from "@/lib/utils";
import type { ApiResponse, DataSource, ProjectData } from "@/types";

interface DashboardProps {
  token: string;
  initialData: ProjectData;
  initialSource: DataSource;
  /** Auto-refresh cadence in seconds. */
  refreshIntervalSeconds: number;
}

/**
 * Client-side dashboard shell.
 *
 * The page renders this with server-fetched `initialData` (fast first paint,
 * no loading flash). From there this component polls the API route every
 * `refreshIntervalSeconds` so the client always sees near-live Notion data.
 * Polling pauses while the tab is hidden and resumes/refetches on focus.
 */
export function Dashboard({
  token,
  initialData,
  initialSource,
  refreshIntervalSeconds,
}: DashboardProps) {
  const [project, setProject] = useState<ProjectData>(initialData);
  const [source, setSource] = useState<DataSource>(initialSource);
  const [fetchedAt, setFetchedAt] = useState<string>(new Date().toISOString());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Bumped on a timer purely to keep relative timestamps ("2 minutes ago") fresh.
  const [, forceTick] = useState(0);

  // Guard against overlapping fetches.
  const inFlight = useRef(false);

  const refresh = useCallback(
    async (silent = false) => {
      if (inFlight.current) return;
      inFlight.current = true;
      if (!silent) setIsRefreshing(true);
      try {
        const res = await fetch(`/api/client/${token}`, { cache: "no-store" });
        const json: ApiResponse = await res.json();
        if (json.ok) {
          setProject(json.data);
          setSource(json.source);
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
    [token],
  );

  // Auto-refresh loop (pauses when tab hidden, refetches on return).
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

  // Re-render every 15s so "time ago" labels stay accurate between fetches.
  useEffect(() => {
    const id = setInterval(() => forceTick((t) => t + 1), 15_000);
    return () => clearInterval(id);
  }, []);

  const accent = project.branding?.accentColor || undefined;
  const logoUrl = project.branding?.logoUrl || undefined;
  const companyName = project.branding?.companyName || project.clientName;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Branded accent strip */}
      <div
        className="h-1.5 w-full bg-brand-600"
        style={accent ? { backgroundColor: accent } : undefined}
      />

      {/* ---------------------------------------------------------------- Header */}
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt={`${companyName} logo`}
                  className="h-11 w-11 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                />
              ) : (
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-sm font-bold text-white"
                  style={accent ? { backgroundColor: accent } : undefined}
                >
                  {initials(companyName) || "PR"}
                </span>
              )}
              <div>
                <h1 className="text-xl font-bold leading-tight sm:text-2xl">
                  {project.projectName}
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">{companyName}</p>
              </div>
            </div>

            {/* Actions — hidden when printing/exporting to PDF */}
            <div className="flex items-center gap-2 print:hidden">
              <ExportButton />
              <ThemeToggle />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <StatusBadge status={project.status} />
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <RefreshIcon className={cx("h-3.5 w-3.5", isRefreshing && "animate-spin")} />
              <span title={formatDateTime(fetchedAt)}>
                Synced {timeAgo(fetchedAt)} · auto-refreshes every {refreshIntervalSeconds}s
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* ------------------------------------------------------------------ Main */}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {error ? (
          <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200 print:hidden">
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

        <OverviewCards project={project} />

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left column */}
          <div className="space-y-6 lg:col-span-2">
            <SectionCard title="Project overview">
              <ProgressBar value={project.progress} />
              <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    Client
                  </dt>
                  <dd className="mt-1 text-sm font-medium">{project.clientName || "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    Team size
                  </dt>
                  <dd className="mt-1 text-sm font-medium">
                    {project.team.length} member{project.team.length === 1 ? "" : "s"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    Last updated
                  </dt>
                  <dd className="mt-1 text-sm font-medium">{formatDateTime(project.lastUpdated)}</dd>
                </div>
              </dl>
            </SectionCard>

            <SectionCard title="Notes">
              {project.notes ? (
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {project.notes}
                </p>
              ) : (
                <EmptyState
                  title="No notes yet"
                  description="Project notes added in Notion will appear here."
                />
              )}
            </SectionCard>
          </div>

          {/* Right column */}
          <div className="space-y-6">
            <MilestoneTracker milestones={project.milestones} />
            <Timeline items={project.activity} />
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-10 flex flex-col items-center gap-1 border-t border-slate-200 pt-6 text-center text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <LockIcon className="h-3.5 w-3.5" />
            Secure read-only dashboard
          </span>
          <span>
            {source === "mock" ? "Showing demo data" : "Live data from Notion"} · Powered by your
            project workspace
          </span>
        </footer>
      </main>
    </div>
  );
}
