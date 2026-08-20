import { prisma } from "@/lib/prisma";

export interface DailyPoint {
  date: string; // YYYY-MM-DD
  visits: number;
  clicks: number;
}

export interface LinkPerformance {
  id: string;
  title: string;
  clicks: number;
  ctr: number; // clicks / total visits in range, 0..1
}

export interface BreakdownRow {
  label: string;
  count: number;
  share: number; // 0..1, relative to the largest row's total
}

export interface ProfileAnalytics {
  profile: {
    id: string;
    slug: string;
    displayName: string;
  };
  rangeDays: number;
  totalVisits: number;
  totalClicks: number;
  clickThroughRate: number;
  daily: DailyPoint[];
  linkPerformance: LinkPerformance[];
  sources: BreakdownRow[];
  devices: BreakdownRow[];
  countries: BreakdownRow[];
}

function toShareRows(counts: Map<string, number>): BreakdownRow[] {
  const rows = Array.from(counts.entries())
    .map(([label, count]) => ({ label, count, share: 0 }))
    .sort((a, b) => b.count - a.count);
  const max = rows[0]?.count ?? 1;
  return rows.map((row) => ({ ...row, share: row.count / max }));
}

/**
 * Assembles every number the dashboard needs for one profile in a
 * handful of queries. Kept intentionally simple (no chart library, no
 * raw SQL) so it's easy to extend — swap the daily-bucket loop below for
 * a `$queryRaw` date_trunc query if you need >90 day ranges efficiently.
 */
export async function getProfileAnalytics(
  slug: string,
  rangeDays = 7
): Promise<ProfileAnalytics | null> {
  const profile = await prisma.profile.findUnique({
    where: { slug },
    include: { links: { orderBy: { position: "asc" } } }
  });
  if (!profile) return null;

  const since = new Date();
  since.setDate(since.getDate() - rangeDays);

  const [visits, clicks] = await Promise.all([
    prisma.visit.findMany({
      where: { profileId: profile.id, createdAt: { gte: since } },
      select: {
        createdAt: true,
        utmSource: true,
        referrer: true,
        device: true,
        country: true
      }
    }),
    prisma.click.findMany({
      where: { linkId: { in: profile.links.map((l) => l.id) }, createdAt: { gte: since } },
      select: { linkId: true, createdAt: true }
    })
  ]);

  // --- Daily series -------------------------------------------------
  const dayBuckets = new Map<string, { visits: number; clicks: number }>();
  for (let i = rangeDays - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dayBuckets.set(d.toISOString().slice(0, 10), { visits: 0, clicks: 0 });
  }
  for (const v of visits) {
    const key = v.createdAt.toISOString().slice(0, 10);
    const bucket = dayBuckets.get(key);
    if (bucket) bucket.visits += 1;
  }
  for (const c of clicks) {
    const key = c.createdAt.toISOString().slice(0, 10);
    const bucket = dayBuckets.get(key);
    if (bucket) bucket.clicks += 1;
  }
  const daily: DailyPoint[] = Array.from(dayBuckets.entries()).map(([date, v]) => ({
    date,
    ...v
  }));

  // --- Per-link performance ------------------------------------------
  const clicksByLink = new Map<string, number>();
  for (const c of clicks) {
    clicksByLink.set(c.linkId, (clicksByLink.get(c.linkId) ?? 0) + 1);
  }
  const linkPerformance: LinkPerformance[] = profile.links
    .map((link) => {
      const linkClicks = clicksByLink.get(link.id) ?? 0;
      return {
        id: link.id,
        title: link.title,
        clicks: linkClicks,
        ctr: visits.length > 0 ? linkClicks / visits.length : 0
      };
    })
    .sort((a, b) => b.clicks - a.clicks);

  // --- Breakdown: acquisition source ---------------------------------
  const sourceCounts = new Map<string, number>();
  for (const v of visits) {
    let label = v.utmSource;
    if (!label && v.referrer) {
      try {
        label = new URL(v.referrer).hostname.replace(/^www\./, "");
      } catch {
        label = "other";
      }
    }
    label = label || "direct";
    sourceCounts.set(label, (sourceCounts.get(label) ?? 0) + 1);
  }

  // --- Breakdown: device -----------------------------------------------
  const deviceCounts = new Map<string, number>();
  for (const v of visits) {
    const label = v.device ?? "Unknown";
    deviceCounts.set(label, (deviceCounts.get(label) ?? 0) + 1);
  }

  // --- Breakdown: country ------------------------------------------------
  const countryCounts = new Map<string, number>();
  for (const v of visits) {
    const label = v.country ?? "Unknown";
    countryCounts.set(label, (countryCounts.get(label) ?? 0) + 1);
  }

  const totalVisits = visits.length;
  const totalClicks = clicks.length;

  return {
    profile: { id: profile.id, slug: profile.slug, displayName: profile.displayName },
    rangeDays,
    totalVisits,
    totalClicks,
    clickThroughRate: totalVisits > 0 ? totalClicks / totalVisits : 0,
    daily,
    linkPerformance,
    sources: toShareRows(sourceCounts),
    devices: toShareRows(deviceCounts),
    countries: toShareRows(countryCounts)
  };
}

export async function listProfileSlugs(): Promise<{ slug: string; displayName: string }[]> {
  return prisma.profile.findMany({
    select: { slug: true, displayName: true },
    orderBy: { createdAt: "asc" }
  });
}
