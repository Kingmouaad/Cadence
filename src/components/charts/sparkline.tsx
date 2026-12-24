import { useId } from "react";
import { sparkline } from "@/lib/chart";

type SparklineProps = { values: number[]; width: number; height: number; tone?: "accent" | "down"; filled?: boolean };

/** Decorative trend line. The numbers next to it carry the meaning, so it is hidden from screen readers. */
export function Sparkline({ values, width, height, tone = "accent", filled = false }: SparklineProps) {
  const gradient = useId();
  const color = `var(--${tone})`;
  const { line, area, end } = sparkline(values, { width, height, padX: 4, padTop: 5, padBottom: 5 });
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="block overflow-visible" aria-hidden>
      {filled && (
        <>
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity=".3" />
              <stop offset="1" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={area} fill={`url(#${gradient})`} />
          <circle cx={end.x} cy={end.y} r="2.6" fill={color} />
        </>
      )}
      <path d={line} fill="none" stroke={color} strokeWidth={filled ? 2 : 1.8} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
