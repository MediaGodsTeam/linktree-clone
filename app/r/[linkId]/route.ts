import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { appendUtmToUrl, buildRequestContext, SESSION_COOKIE } from "@/lib/tracking";

interface RouteParams {
  params: { linkId: string };
}

/**
 * This is the whole trick that makes click tracking possible: every link
 * button on a profile page points here instead of straight at the
 * destination. We log the click (who, from where, on which link) and only
 * then redirect — so nothing about the visitor's path is lost.
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  const link = await prisma.link.findUnique({
    where: { id: params.linkId },
    include: { profile: { select: { id: true, isPublished: true } } }
  });

  // Unknown or deactivated link — send people somewhere sane rather than
  // a bare 404, in case an old/shared URL still points here.
  if (!link || !link.isActive || !link.profile.isPublished) {
    return NextResponse.redirect(new URL("/", request.url), { status: 302 });
  }

  const sessionId =
    request.cookies.get(SESSION_COOKIE)?.value ?? crypto.randomUUID();

  const context = await buildRequestContext(request.headers);
  const referer = request.headers.get("referer");

  // Recover the UTM params that brought this visitor to the profile page
  // in the first place, by looking up their most recent Visit in this
  // session. This is what lets us carry acquisition source through to the
  // destination URL, and is why click.utmSource can be populated even
  // though the click itself carries no query string.
  const recentVisit = await prisma.visit.findFirst({
    where: { sessionId, profileId: link.profile.id },
    orderBy: { createdAt: "desc" }
  });

  await prisma.click.create({
    data: {
      linkId: link.id,
      visitId: recentVisit?.id,
      sessionId,
      referrer: referer,
      utmSource: recentVisit?.utmSource,
      utmMedium: recentVisit?.utmMedium,
      utmCampaign: recentVisit?.utmCampaign,
      device: context.device,
      os: context.os,
      browser: context.browser,
      country: context.country,
      city: context.city,
      ipHash: context.ipHash,
      userAgent: context.userAgent
    }
  });

  const destination = appendUtmToUrl(link.targetUrl, {
    utmSource: recentVisit?.utmSource ?? null,
    utmMedium: recentVisit?.utmMedium ?? null,
    utmCampaign: recentVisit?.utmCampaign ?? null,
    utmContent: recentVisit?.utmContent ?? null,
    utmTerm: recentVisit?.utmTerm ?? null
  });

  const response = NextResponse.redirect(destination, { status: 302 });

  if (!request.cookies.get(SESSION_COOKIE)) {
    response.cookies.set(SESSION_COOKIE, sessionId, {
      maxAge: 60 * 60 * 24 * 180,
      httpOnly: true,
      sameSite: "lax",
      path: "/"
    });
  }

  return response;
}
