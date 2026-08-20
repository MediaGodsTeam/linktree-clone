export default function StatCard({
  label,
  value,
  hint
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-card border border-line bg-white/60 px-5 py-4">
      <div className="font-mono text-[11px] uppercase tracking-wider opacity-50">
        {label}
      </div>
      <div className="mt-1 font-display text-[28px] leading-none">{value}</div>
      {hint ? <div className="mt-1 text-[12px] opacity-50">{hint}</div> : null}
    </div>
  );
}
