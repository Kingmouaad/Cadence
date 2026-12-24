type Segment = { label: string; percent: number };

const COLORS = ["var(--accent)", "var(--accent-2)", "var(--text-3)"];
const RADIUS = 70;
const LENGTH = 2 * Math.PI * RADIUS;

/** Percentages must add up to 100. The legend repeats every value as text. */
export function Donut({ segments }: { segments: Segment[] }) {
  const biggest = segments.reduce((best, s) => (s.percent > best.percent ? s : best));
  const startOf = (index: number) => segments.slice(0, index).reduce((sum, s) => sum + s.percent, 0) / 100;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-5">
      <svg viewBox="0 0 180 180" width="150" height="150" className="shrink-0" aria-hidden>
        <g transform="rotate(-90 90 90)" fill="none" strokeWidth="24">
          <circle cx="90" cy="90" r={RADIUS} stroke="var(--track)" />
          {segments.map((segment, i) => (
            <circle
              key={segment.label} cx="90" cy="90" r={RADIUS} stroke={COLORS[i]}
              strokeDasharray={`${Math.max(0, (LENGTH * segment.percent) / 100 - 3)} ${LENGTH}`}
              strokeDashoffset={-LENGTH * startOf(i)}
            />
          ))}
        </g>
        <text x="90" y="86" textAnchor="middle" fill="var(--text)" fontSize="26" fontWeight="600">{biggest.percent}%</text>
        <text x="90" y="106" textAnchor="middle" fill="var(--text-3)" fontSize="12">{biggest.label}</text>
      </svg>
      <ul className="flex flex-[1_1_120px] flex-col gap-2.5">
        {segments.map((segment, i) => (
          <li key={segment.label} className="flex items-center gap-[9px] text-[13px]">
            <span className="size-[9px] shrink-0 rounded-[3px]" style={{ background: COLORS[i] }} />
            <span className="flex-1 text-fg-2">{segment.label}</span>
            <span className="font-semibold">{segment.percent}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
