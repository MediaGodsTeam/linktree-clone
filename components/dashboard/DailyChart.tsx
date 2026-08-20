import type { DailyPoint } from "@/lib/analytics";

export default function DailyChart({ data }: { data: DailyPoint[] }) {
  const max = Math.max(1, ...data.map((d) => Math.max(d.visits, d.clicks)));

  return (
    <div>
      <div className="flex items-end gap-2 sm:gap-3" style={{ height: 140 }}>
        {data.map((point) => (
          <div key={point.date} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex h-full w-full items-end gap-[3px]">
              <div
                className="flex-1 rounded-t bg-signalSoft"
                style={{ height: `${(point.visits / max) * 100}%` }}
                title={`${point.visits} визитов`}
              />
              <div
                className="flex-1 rounded-t bg-signal"
                style={{ height: `${(point.clicks / max) * 100}%` }}
                title={`${point.clicks} кликов`}
              />
            </div>
            <span className="font-mono text-[10px] opacity-40">
              {point.date.slice(5)}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-4 text-[12px] opacity-60">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-signalSoft" /> Визиты
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-signal" /> Клики
        </span>
      </div>
    </div>
  );
}
