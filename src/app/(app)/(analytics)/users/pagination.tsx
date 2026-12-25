import { Icon } from "@/components/ui/icons";
import { pageTokens } from "@/lib/customer-query";

type PaginationProps = { page: number; pages: number; onPage: (page: number) => void };

const ARROW = "inline-flex size-8 items-center justify-center rounded-lg border border-line text-fg-2 hover:bg-card-2 disabled:opacity-40";

export function Pagination({ page, pages, onPage }: PaginationProps) {
  return (
    <nav aria-label="Pages" className="flex items-center gap-1">
      <button type="button" className={ARROW} disabled={page <= 1} aria-label="Previous page" onClick={() => onPage(page - 1)}><Icon name="chevronLeft" size={15} /></button>
      <span className="px-2 text-[13px] text-fg-2 sm:hidden">{page} / {pages}</span>
      {pageTokens(page, pages).map((token, i) => token === "gap" ? (
        <span key={`gap-${i}`} className="hidden min-w-5 text-center text-[13px] text-fg-3 sm:inline">…</span>
      ) : (
        <button
          key={token} type="button" onClick={() => onPage(token)} aria-label={`Page ${token}`} aria-current={token === page ? "page" : undefined}
          className={`hidden h-8 min-w-8 rounded-lg px-2 text-[13px] transition-colors sm:block ${token === page ? "bg-accent font-semibold text-white" : "font-medium text-fg-2 hover:bg-card-2 hover:text-fg"}`}
        >{token}</button>
      ))}
      <button type="button" className={ARROW} disabled={page >= pages} aria-label="Next page" onClick={() => onPage(page + 1)}><Icon name="chevronRight" size={15} /></button>
    </nav>
  );
}
