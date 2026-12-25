import type { ComponentProps, CSSProperties, ReactNode } from "react";

/** On phones each row becomes a card (see `.stack` in globals.css), so give every Td that needs one a `label`. */
export function Table({ label, minWidth, children }: { label: string; minWidth: number; children: ReactNode }) {
  return (
    // Focusable so keyboard users can scroll wide tables on small screens.
    // `relative` keeps the invisible sr-only labels inside the scrolling box.
    <div className="scroll-x relative" role="region" aria-label={label} tabIndex={0}>
      <table className="stack w-full border-collapse sm:min-w-(--min)" style={{ "--min": `${minWidth}px` } as CSSProperties}>{children}</table>
    </div>
  );
}

export function Th({ className = "", ...props }: ComponentProps<"th">) {
  return <th scope="col" className={`border-b border-line px-2 py-3 text-left lap:px-4 text-[11px] font-semibold uppercase tracking-[.05em] whitespace-nowrap text-fg-3 ${className}`} {...props} />;
}

export function Td({ muted = false, label, className = "", ...props }: ComponentProps<"td"> & { muted?: boolean; label?: string }) {
  return <td data-label={label} className={`border-b border-line px-2 py-3 lap:px-4 whitespace-nowrap ${muted ? "text-[13px] text-fg-2" : "text-[13.5px]"} ${className}`} {...props} />;
}

export function Tr({ className = "", ...props }: ComponentProps<"tr">) {
  return <tr className={`transition-colors hover:bg-card-2 ${className}`} {...props} />;
}
