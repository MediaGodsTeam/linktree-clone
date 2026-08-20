import Link from "next/link";
import { getProfileAnalytics, listProfileSlugs } from "@/lib/analytics";
import StatCard from "@/components/dashboard/StatCard";
import DailyChart from "@/components/dashboard/DailyChart";
import LinkTicker from "@/components/dashboard/LinkTicker";
import BarList from "@/components/dashboard/BarList";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: { slug?: string; range?: string };
}

const RANGE_OPTIONS = [7, 14, 30];

export default async function DashboardPage({ searchParams }: PageProps) {
  const profiles = await listProfileSlugs();
  const activeSlug = searchParams.slug ?? profiles[0]?.slug;
  const rangeDays = Number(searchParams.range) || 7;

  if (!activeSlug) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="font-display text-2xl">Пока нет профилей</h1>
        <p className="mt-2 text-[14px] opacity-70">
          Создайте профиль через Prisma Studio или сид-скрипт (см. README), чтобы
          увидеть аналитику.
        </p>
      </main>
    );
  }

  const analytics = await getProfileAnalytics(activeSlug, rangeDays);
  if (!analytics) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="font-display text-2xl">Профиль «{activeSlug}» не найден</h1>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-10 sm:py-14">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-wider opacity-50">
            Аналитика
          </div>
          <h1 className="mt-1 font-display text-[26px]">{analytics.profile.displayName}</h1>
          <a
            href={`/${analytics.profile.slug}`}
            target="_blank"
            className="text-[13px] text-signal underline underline-offset-2"
          >
            /{analytics.profile.slug} →
          </a>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex overflow-hidden rounded-full border border-line">
            {RANGE_OPTIONS.map((d) => (
              <Link
                key={d}
                href={`/dashboard?slug=${activeSlug}&range=${d}`}
                className={`px-3 py-1.5 text-[13px] ${
                  d === rangeDays ? "bg-signal text-white" : "bg-white"
                }`}
              >
                {d}д
              </Link>
            ))}
          </div>
        </div>
      </header>

      {profiles.length > 1 && (
        <nav className="mt-3 flex flex-wrap gap-2">
          {profiles.map((p) => (
            <Link
              key={p.slug}
              href={`/dashboard?slug=${p.slug}&range=${rangeDays}`}
              className={`rounded-full border px-3 py-1 text-[12px] ${
                p.slug === activeSlug
                  ? "border-signal bg-signal text-white"
                  : "border-line bg-white opacity-70"
              }`}
            >
              {p.displayName}
            </Link>
          ))}
        </nav>
      )}

      <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Визиты" value={String(analytics.totalVisits)} />
        <StatCard label="Клики" value={String(analytics.totalClicks)} />
        <StatCard
          label="CTR"
          value={`${(analytics.clickThroughRate * 100).toFixed(1)}%`}
          hint="клики / визиты"
        />
        <StatCard label="Период" value={`${analytics.rangeDays}д`} />
      </section>

      <section className="mt-8 rounded-card border border-line bg-white/60 p-5">
        <h2 className="font-display text-[17px]">Динамика</h2>
        <div className="mt-4">
          <DailyChart data={analytics.daily} />
        </div>
      </section>

      <section className="mt-6 rounded-card border border-line bg-white/60 p-5">
        <h2 className="font-display text-[17px]">Ссылки по кликам</h2>
        <div className="mt-3">
          <LinkTicker links={analytics.linkPerformance} />
        </div>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-card border border-line bg-white/60 p-5">
          <h3 className="font-display text-[15px]">Источники</h3>
          <div className="mt-3">
            <BarList rows={analytics.sources} />
          </div>
        </div>
        <div className="rounded-card border border-line bg-white/60 p-5">
          <h3 className="font-display text-[15px]">Устройства</h3>
          <div className="mt-3">
            <BarList rows={analytics.devices} />
          </div>
        </div>
        <div className="rounded-card border border-line bg-white/60 p-5">
          <h3 className="font-display text-[15px]">География</h3>
          <div className="mt-3">
            <BarList rows={analytics.countries} />
          </div>
        </div>
      </section>
    </main>
  );
}
