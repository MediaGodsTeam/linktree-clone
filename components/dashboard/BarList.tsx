import type { BreakdownRow } from "@/lib/analytics";

export default function BarList({ rows }: { rows: BreakdownRow[] }) {
  if (rows.length === 0) {
    return <p className="text-[13px] opacity-50">Нет данных за этот период.</p>;
  }

  return (
    <ul className="flex flex-col gap-2.5">
      {rows.slice(0, 8).map((row) => (
        <li key={row.label} className="flex items-center gap-3">
          <span className="w-28 shrink-0 truncate text-[13px]">{row.label}</span>
          <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-line/60">
            <span
              className="absolute inset-y-0 left-0 rounded-full bg-signal"
              style={{ width: `${Math.max(row.share * 100, 4)}%` }}
            />
          </span>
          <span className="w-10 shrink-0 text-right font-mono text-[12px] tabular-nums opacity-60">
            {row.count}
          </span>
        </li>
      ))}
    </ul>
  );
}
