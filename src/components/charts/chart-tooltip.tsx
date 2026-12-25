const HEIGHT = 46;

type ChartTooltipProps = {
  x: number; y: number; label: string; value: string;
  /** The chart's width, and the free space to keep at both sides and above. */
  width: number; pad: number; top: number;
};

/** The reading box, drawn inside the chart's <svg>. It stays inside the chart, above the point when it fits. */
export function ChartTooltip({ x, y, label, value, width, pad, top }: ChartTooltipProps) {
  const boxWidth = Math.max(112, label.length * 6.4 + 40);
  const left = Math.max(pad, Math.min(x - boxWidth / 2, width - pad - boxWidth));
  const above = y - HEIGHT - 14;
  return (
    <g pointerEvents="none" transform={`translate(${left},${above < top ? y + 16 : above})`}>
      <rect width={boxWidth} height={HEIGHT} rx="10" fill="var(--card)" stroke="var(--border-strong)" />
      <circle cx="15" cy="17" r="3.5" fill="var(--accent)" />
      <text x="25" y="20.5" fill="var(--text-2)" fontSize="11.5" fontWeight="500">{label}</text>
      <text x="15" y="37" fill="var(--text)" fontSize="15" fontWeight="600">{value}</text>
    </g>
  );
}
