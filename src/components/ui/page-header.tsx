import type { ReactNode } from "react";

type PageHeaderProps = { title: string; subtitle: string; children?: ReactNode };

/** `children` go above the title: the breadcrumb on detail screens. */
export function PageHeader({ title, subtitle, children }: PageHeaderProps) {
  return (
    <header className="mb-[22px]">
      {children}
      <h1 className="text-[23px] font-semibold tracking-[-.02em]">{title}</h1>
      <p className="mt-[5px] text-[13.5px] text-fg-2">{subtitle}</p>
    </header>
  );
}
