const HEIGHTS = [22, 46, 64, 58, 40, 18, 14, 30, 58, 82, 70, 52, 24, 16, 36, 66, 100, 80, 60, 28, 20, 42, 74, 92, 78, 56, 26, 18];

/** Decoration only: the shape of a rhythm, with no numbers, so nobody can take it for data. */
export function GhostBeats({ height }: { height: number }) {
  return (
    <div aria-hidden className="flex items-center justify-between gap-1" style={{ height }}>
      {HEIGHTS.map((h, i) => <span key={i} className={`w-2 max-w-2 flex-1 rounded-full ${h === 100 ? "bg-(--beat)" : "bg-accent opacity-35"}`} style={{ height: `${h}%` }} />)}
    </div>
  );
}
