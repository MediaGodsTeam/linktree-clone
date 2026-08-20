import { UAParser } from "ua-parser-js";

// NOTE: this module must stay Edge-runtime compatible (it's imported by
// middleware.ts), so IP hashing uses the standard Web Crypto API instead
// of Node's `crypto` module.

export const SESSION_COOKIE = "ltc_sid";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 180; // 180 days

export interface RequestContext {
  device: string | null;
  os: string | null;
  browser: string | null;
  country: string | null;
  city: string | null;
  ipHash: string | null;
  userAgent: string | null;
}

export interface UtmParams {
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  utmTerm: string | null;
}

/**
 * Parses device/OS/browser out of a raw User-Agent string.
 */
export function parseUserAgent(userAgent: string | null): {
  device: string | null;
  os: string | null;
  browser: string | null;
} {
  if (!userAgent) return { device: null, os: null, browser: null };

  const parser = new UAParser(userAgent);
  const result = parser.getResult();

  const deviceType = result.device.type; // "mobile" | "tablet" | undefined (=> desktop)
  const device = deviceType
    ? deviceType.charAt(0).toUpperCase() + deviceType.slice(1)
    : "Desktop";

  const os = result.os.name
    ? [result.os.name, result.os.version].filter(Boolean).join(" ")
    : null;

  const browser = result.browser.name ?? null;

  return { device, os, browser };
}

/**
 * Reads geo data injected by Vercel's edge network. Falls back to nulls
 * when running somewhere without that header (e.g. local dev, other hosts).
 * Swap this out for a geo-IP lookup service if you deploy elsewhere.
 */
export function getGeoFromHeaders(headers: Headers): {
  country: string | null;
  city: string | null;
} {
  const country = headers.get("x-vercel-ip-country");
  const cityRaw = headers.get("x-vercel-ip-city");
  const city = cityRaw ? decodeURIComponent(cityRaw) : null;
  return { country: country || null, city: city || null };
}

/**
 * We deliberately never store raw IP addresses — only a salted, truncated
 * hash. That's enough to de-duplicate without keeping PII. Uses Web Crypto
 * (not Node's `crypto` module) so this stays usable from Edge middleware.
 */
export async function hashIp(ip: string | null): Promise<string | null> {
  if (!ip) return null;
  const salt = process.env.IP_HASH_SALT ?? "dev-salt-change-me";
  const encoder = new TextEncoder();
  const data = encoder.encode(salt + ip);
  const digest = await crypto.subtle.digest("SHA-256", data);
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return hex.slice(0, 24);
}

export function getClientIp(headers: Headers): string | null {
  const forwardedFor = headers.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0].trim();
  return headers.get("x-real-ip");
}

/**
 * Builds the full request context (device/geo/ip) shared by both
 * visit and click tracking so the two stay consistent.
 */
export async function buildRequestContext(headers: Headers): Promise<RequestContext> {
  const userAgent = headers.get("user-agent");
  const { device, os, browser } = parseUserAgent(userAgent);
  const { country, city } = getGeoFromHeaders(headers);
  const ipHash = await hashIp(getClientIp(headers));

  return { device, os, browser, country, city, ipHash, userAgent };
}

/**
 * Pulls standard UTM params off a URLSearchParams instance.
 */
export function extractUtm(searchParams: URLSearchParams): UtmParams {
  return {
    utmSource: searchParams.get("utm_source"),
    utmMedium: searchParams.get("utm_medium"),
    utmCampaign: searchParams.get("utm_campaign"),
    utmContent: searchParams.get("utm_content"),
    utmTerm: searchParams.get("utm_term")
  };
}

/**
 * Carries the UTM params that brought someone to the profile page
 * forward into the outbound link, so a pixel/analytics tool on the
 * destination site (e.g. your own website, a Telegram landing bot)
 * can be stitched to the same acquisition source.
 */
export function appendUtmToUrl(targetUrl: string, utm: UtmParams): string {
  try {
    const url = new URL(targetUrl);
    const map: Record<string, string | null> = {
      utm_source: utm.utmSource,
      utm_medium: utm.utmMedium,
      utm_campaign: utm.utmCampaign,
      utm_content: utm.utmContent,
      utm_term: utm.utmTerm
    };
    for (const [key, value] of Object.entries(map)) {
      // Don't overwrite params the destination link already defines.
      if (value && !url.searchParams.has(key)) {
        url.searchParams.set(key, value);
      }
    }
    return url.toString();
  } catch {
    // targetUrl wasn't a valid absolute URL — return it untouched
    // rather than breaking the redirect.
    return targetUrl;
  }
}

/**
 * Generates a random session id (used as a first-party cookie) so we
 * can connect a Visit to the Clicks that follow it in the same session.
 */
export function generateSessionId(): string {
  return crypto.randomUUID();
}
