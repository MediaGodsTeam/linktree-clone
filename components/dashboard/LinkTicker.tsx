import type { LinkPerformance } from "@/lib/analytics";

export default function LinkTicker({ links }: { links: LinkPerformance[] }) {
  const maxClicks = Math.max(1, ...links.map((l) => l.clicks));

  if (links.length === 0) {
    return <p className="text-[13px] opacity-50">На этом профиле пока нет ссылок.</p>;
  }

  return (
    <ul className="divide-y divide-line">
      {links.map((link, i) => (
        <li key={link.id} className="flex items-center gap-4 py-3">
          <span className="w-6 shrink-0 font-mono text-[12px] tabular-nums opacity-40">
            {String(i + 1).padStart(2, "0")}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-3">
              <span className="truncate text-[14px] font-medium">{link.title}</span>
              <span className="shrink-0 font-mono text-[12px] tabular-nums opacity-60">
                {link.clicks} · {(link.ctr * 100).toFixed(1)}%
              </span>
            </div>
            <div className="relative mt-1.5 h-1.5 overflow-hidden rounded-full bg-line/60">
              <span
                className="absolute inset-y-0 left-0 rounded-full bg-signal"
                style={{ width: `${(link.clicks / maxClicks) * 100}%` }}
              />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
