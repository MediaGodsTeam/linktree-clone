import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { buildRequestContext, extractUtm } from "@/lib/tracking";
import ProfilePage, { ProfileTheme } from "@/components/ProfilePage";

export const dynamic = "force-dynamic"; // every request must be tracked individually

interface PageProps {
  params: { slug: string };
  searchParams: { [key: string]: string | string[] | undefined };
}

async function getProfile(slug: string) {
  return prisma.profile.findUnique({
    where: { slug, isPublished: true },
    include: {
      links: {
        where: { isActive: true },
        orderBy: { position: "asc" }
      }
    }
  });
}

/**
 * Fire-and-forget visit logging. We don't want a slow insert to delay
 * the page render for a real visitor, so this is deliberately not awaited
 * by the caller for the happy path — but since Next.js Server Components
 * don't support true background work post-response, we keep it a fast,
 * single-row insert and await it. If this insert ever becomes a latency
 * concern, swap it for a call to /api/track-visit via `fetch(..., { keepalive: true })`
 * from a tiny client component instead.
 */
async function recordVisit(
  profileId: string,
  sessionId: string,
  rawSearchParams: PageProps["searchParams"]
) {
  const headersList = headers();
  const context = await buildRequestContext(headersList);

  // searchParams values can be string | string[] | undefined — normalize
  // to a URLSearchParams instance so extractUtm() has one shape to read.
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(rawSearchParams)) {
    if (typeof value === "string") params.set(key, value);
    else if (Array.isArray(value) && value[0]) params.set(key, value[0]);
  }
  const utm = extractUtm(params);

  await prisma.visit.create({
    data: {
      profileId,
      sessionId,
      referrer: headersList.get("referer"),
      utmSource: utm.utmSource,
      utmMedium: utm.utmMedium,
      utmCampaign: utm.utmCampaign,
      utmContent: utm.utmContent,
      utmTerm: utm.utmTerm,
      device: context.device,
      os: context.os,
      browser: context.browser,
      country: context.country,
      city: context.city,
      ipHash: context.ipHash,
      userAgent: context.userAgent
    }
  });
}

export default async function ProfileRoute({ params, searchParams }: PageProps) {
  const profile = await getProfile(params.slug);
  if (!profile) notFound();

  const headersList = headers();
  const sessionId = headersList.get("x-session-id") ?? crypto.randomUUID();

  await recordVisit(profile.id, sessionId, searchParams);

  return (
    <ProfilePage
      profile={{
        slug: profile.slug,
        displayName: profile.displayName,
        bio: profile.bio,
        avatarUrl: profile.avatarUrl,
        theme: (profile.theme as ProfileTheme | null) ?? undefined,
        links: profile.links.map((link) => ({
          id: link.id,
          title: link.title,
          subtitle: link.subtitle,
          icon: link.icon
        }))
      }}
    />
  );
}
