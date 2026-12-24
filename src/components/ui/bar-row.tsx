/** The coloured bar only. `data-bar` lets <Reveal> grow it from the left. */
export function Bar({ percent, height = 8 }: { percent: number; height?: number }) {
  return (
    <div className="flex-1 overflow-hidden rounded-md bg-track" style={{ height }}>
      <div data-bar className="h-full origin-left rounded-md bg-linear-to-r from-accent to-accent-2" style={{ width: `${Math.min(100, Math.max(0, percent))}%` }} />
    </div>
  );
}

type BarRowProps = { label: string; value: string; percent: number; labelWidth?: number };

/** Label, bar, number on one line. */
export function BarRow({ label, value, percent, labelWidth = 96 }: BarRowProps) {
  return (
    <li className="flex items-center gap-3 text-[13px]">
      <span title={label} className="shrink-0 truncate text-fg-2" style={{ width: labelWidth }}>{label}</span>
      <Bar percent={percent} />
      <span className="min-w-[46px] text-right font-semibold">{value}</span>
    </li>
  );
}

type StackedBarProps = { label: string; value: string; share: string; percent: number; note?: string };

/** Label and number above a full-width bar. */
export function StackedBar({ label, value, share, percent, note }: StackedBarProps) {
  return (
    <li>
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]">
        <span className="text-fg-2">{label}</span>
        <span className="font-semibold">{value}<span className="ml-2 font-medium text-fg-3">{share}</span></span>
      </div>
      <div className="flex"><Bar percent={percent} height={10} /></div>
      {note && <p className="mt-1 text-[11.5px] text-fg-3">{note}</p>}
    </li>
  );
}
