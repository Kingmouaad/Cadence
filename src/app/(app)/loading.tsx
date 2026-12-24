export default function Loading() {
  return (
    <div role="status" aria-label="Loading">
      <div className="skeleton mb-6 h-12 w-56" />
      <div className="mb-[18px] grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-[116px]" />)}
      </div>
      <div className="grid gap-4 lap:grid-cols-[2fr_1fr]">
        <div className="skeleton h-[300px]" />
        <div className="skeleton h-[300px]" />
      </div>
    </div>
  );
}
