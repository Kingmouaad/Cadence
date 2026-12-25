type Cohort = { label: string; size: number; cells: number[] };

const HEAD = "pb-1 text-[10.5px] font-semibold tracking-[.06em] text-fg-3 uppercase";

export function CohortGrid({ cohorts }: { cohorts: Cohort[] }) {
  return (
    <div className="scroll-x mt-3" role="region" aria-label="Retention cohorts" tabIndex={0}>
      <table className="w-full border-separate border-spacing-1 sm:min-w-[520px] sm:border-spacing-1.5">
        <thead>
          <tr>
            <th scope="col" className={`${HEAD} text-left`}>Cohort</th>
            <th scope="col" className={`${HEAD} hidden text-left sm:table-cell`}>Size</th>
            {cohorts.map((_, week) => <th key={week} scope="col" className={HEAD}><span className="max-sm:sr-only">Wk </span>{week}</th>)}
          </tr>
        </thead>
        <tbody>
          {cohorts.map((cohort) => (
            <tr key={cohort.label}>
              <th scope="row" className="text-left text-xs font-normal whitespace-nowrap text-fg-2">{cohort.label}</th>
              <td className="hidden text-xs text-fg-3 sm:table-cell">{cohort.size}</td>
              {cohort.cells.map((percent, week) => (
                <td
                  key={week}
                  className={`h-[34px] rounded-lg text-center text-[11px] sm:text-xs font-semibold ${percent > 60 ? "text-white light:text-fg" : "text-fg"}`}
                  style={{ background: `color-mix(in oklab, var(--accent) ${Math.round(percent * 0.82)}%, var(--track))` }}
                >
                  {percent}%
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
