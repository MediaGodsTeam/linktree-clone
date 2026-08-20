import Image from "next/image";

export interface ProfileTheme {
  background?: string; // hex
  accent?: string; // hex
  textColor?: string; // hex
  buttonStyle?: "solid" | "outline" | "soft";
}

export interface ProfileLinkView {
  id: string;
  title: string;
  subtitle?: string | null;
  icon?: string | null;
}

export interface ProfileView {
  slug: string;
  displayName: string;
  bio?: string | null;
  avatarUrl?: string | null;
  theme?: ProfileTheme | null;
  links: ProfileLinkView[];
}

const DEFAULTS: Required<ProfileTheme> = {
  background: "#F7F7F3",
  accent: "#2B3A67",
  textColor: "#14140F",
  buttonStyle: "outline"
};

/**
 * Renders a link as a card pointing at our own /r/{linkId} redirect
 * endpoint rather than the destination URL directly — that's what lets
 * the redirect route record a click before sending the visitor onward.
 * See app/r/[linkId]/route.ts.
 */
function LinkCard({
  link,
  index,
  accent,
  buttonStyle
}: {
  link: ProfileLinkView;
  index: number;
  accent: string;
  buttonStyle: string;
}) {
  const baseStyle =
    buttonStyle === "solid"
      ? { backgroundColor: accent, color: "#FFFFFF", borderColor: accent }
      : buttonStyle === "soft"
      ? { backgroundColor: `${accent}1A`, color: accent, borderColor: "transparent" }
      : { backgroundColor: "transparent", color: "inherit", borderColor: accent };

  return (
    <a
      href={`/r/${link.id}`}
      className="tap-highlight-none group flex items-center gap-3 rounded-card border px-4 py-3.5 transition-transform duration-150 ease-out hover:-translate-y-0.5 active:translate-y-0 sm:px-5"
      style={baseStyle}
      data-link-id={link.id}
    >
      <span
        className="font-mono text-[11px] tabular-nums opacity-50"
        aria-hidden
      >
        {String(index + 1).padStart(2, "0")}
      </span>
      <span className="flex-1 min-w-0">
        <span className="block truncate font-body text-[15px] font-medium leading-snug sm:text-base">
          {link.title}
        </span>
        {link.subtitle ? (
          <span className="block truncate text-[13px] opacity-70">
            {link.subtitle}
          </span>
        ) : null}
      </span>
      <span
        aria-hidden
        className="text-[15px] opacity-40 transition-transform duration-150 group-hover:translate-x-0.5"
      >
        →
      </span>
    </a>
  );
}

export default function ProfilePage({ profile }: { profile: ProfileView }) {
  const theme = { ...DEFAULTS, ...(profile.theme ?? {}) };

  return (
    <main
      className="flex min-h-screen flex-col items-center px-5 py-14 sm:py-20"
      style={{ backgroundColor: theme.background, color: theme.textColor }}
    >
      <div className="w-full max-w-[420px]">
        <div className="flex flex-col items-center text-center">
          {profile.avatarUrl ? (
            <Image
              src={profile.avatarUrl}
              alt={profile.displayName}
              width={88}
              height={88}
              className="h-[88px] w-[88px] rounded-full object-cover ring-1 ring-black/5"
            />
          ) : (
            <div
              className="flex h-[88px] w-[88px] items-center justify-center rounded-full text-2xl font-display"
              style={{ backgroundColor: `${theme.accent}22`, color: theme.accent }}
            >
              {profile.displayName.charAt(0).toUpperCase()}
            </div>
          )}

          <h1 className="mt-4 font-display text-[22px] font-medium tracking-tight sm:text-2xl">
            {profile.displayName}
          </h1>

          {profile.bio ? (
            <p className="mt-2 max-w-[340px] text-[14px] leading-relaxed opacity-75 sm:text-[15px]">
              {profile.bio}
            </p>
          ) : null}
        </div>

        <nav className="mt-8 flex flex-col gap-3" aria-label="Links">
          {profile.links.map((link, index) => (
            <LinkCard
              key={link.id}
              link={link}
              index={index}
              accent={theme.accent}
              buttonStyle={theme.buttonStyle}
            />
          ))}
        </nav>

        <footer className="mt-10 flex justify-center">
          <span className="font-mono text-[11px] uppercase tracking-wider opacity-35">
            @{profile.slug}
          </span>
        </footer>
      </div>
    </main>
  );
}
