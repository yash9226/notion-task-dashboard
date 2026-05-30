import { notFound } from "next/navigation";

import { Dashboard } from "@/components/Dashboard";
import { getProjectByToken } from "@/lib/notion";
import { isValidToken } from "@/lib/token";

/**
 * Client dashboard route: /client/[token]
 *
 * This is a Server Component. It validates the token and fetches the initial
 * project on the server (fast first paint, Notion key stays server-side), then
 * hands off to the <Dashboard> client component which polls for live updates.
 *
 * `force-dynamic` ensures the server render reflects current Notion data rather
 * than a build-time snapshot.
 */
export const dynamic = "force-dynamic";

/** Read the refresh cadence from env, with a sane 30s default. */
function getRefreshInterval(): number {
  const raw = Number(process.env.NEXT_PUBLIC_REFRESH_INTERVAL_SECONDS);
  return Number.isFinite(raw) && raw >= 5 ? raw : 30;
}

export default async function ClientDashboardPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  // Next.js 15: route params are async.
  const { token } = await params;

  // Reject malformed tokens up front — never query Notion with junk.
  if (!isValidToken(token)) notFound();

  const resolved = await getProjectByToken(token);

  // Unknown token → 404. This is also the boundary that stops one client from
  // ever seeing another client's data.
  if (!resolved) notFound();

  return (
    <Dashboard
      token={token}
      initialData={resolved.project}
      initialSource={resolved.source}
      refreshIntervalSeconds={getRefreshInterval()}
    />
  );
}
