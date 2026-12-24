import type { ComponentProps, ReactNode } from "react";

export function Table({ label, minWidth, children }: { label: string; minWidth: number; children: ReactNode }) {
  return (
    // Focusable so keyboard users can scroll wide tables on small screens.
    // `relative` keeps the invisible sr-only labels inside the scrolling box.
    <div className="scroll-x relative" role="region" aria-label={label} tabIndex={0}>
      <table className="w-full border-collapse" style={{ minWidth }}>{children}</table>
    </div>
  );
}

export function Th({ className = "", ...props }: ComponentProps<"th">) {
  return <th scope="col" className={`border-b border-line px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[.05em] whitespace-nowrap text-fg-3 ${className}`} {...props} />;
}

export function Td({ muted = false, className = "", ...props }: ComponentProps<"td"> & { muted?: boolean }) {
  return <td className={`border-b border-line px-4 py-3 whitespace-nowrap ${muted ? "text-[13px] text-fg-2" : "text-[13.5px]"} ${className}`} {...props} />;
}

export function Tr({ className = "", ...props }: ComponentProps<"tr">) {
  return <tr className={`transition-colors hover:bg-card-2 ${className}`} {...props} />;
}
