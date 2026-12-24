import type { ReactNode } from "react";

export function Card({ children, className = "p-5 sm:px-[22px]" }: { children: ReactNode; className?: string }) {
  return <section className={`min-w-0 rounded-2xl border border-line bg-card ${className}`}>{children}</section>;
}

export function CardTitle({ title, hint }: { title: string; hint?: string }) {
  return (
    <div>
      <h2 className="text-[15px] font-semibold tracking-[-.01em]">{title}</h2>
      {hint && <p className="mt-[3px] text-[12.5px] text-fg-3">{hint}</p>}
    </div>
  );
}

/** Title on the left, anything on the right, with a line under it. Used above tables. */
export function CardBar({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-[18px] py-4">{children}</div>;
}
