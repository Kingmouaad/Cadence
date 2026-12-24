"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Icon, Logo } from "@/components/ui/icons";
import { rangeParams, rangeQuery } from "@/lib/date-range";
import { BOTTOM_NAV, isActive, MAIN_NAV } from "./navigation";

type SidebarProps = { collapsed: boolean; open: boolean; onCollapse: () => void; onNavigate: () => void };

export function Sidebar({ collapsed, open, onCollapse, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  // Keep the chosen dates while moving between screens.
  const query = rangeQuery(rangeParams(Object.fromEntries(useSearchParams())));

  const links = (items: typeof MAIN_NAV) => items.map(({ href, label, icon, usesRange }) => {
    const active = isActive(pathname, href);
    return (
      <Link
        key={href}
        href={usesRange ? `${href}${query}` : href}
        title={label}
        aria-current={active ? "page" : undefined}
        onClick={onNavigate}
        className={`relative flex items-center gap-[11px] rounded-[9px] px-3 py-[9px] text-[13.5px] transition-colors ${collapsed ? "lap:justify-center lap:px-0" : ""} ${active ? "bg-accent-soft font-semibold text-fg" : "font-medium text-fg-2 hover:bg-card-2 hover:text-fg"}`}
      >
        <span className={`absolute top-1/2 -left-3 w-[3px] -translate-y-1/2 rounded-r bg-accent transition-[height] ${active ? "h-[18px]" : "h-0"}`} />
        <Icon name={icon} className="shrink-0" />
        <span className={collapsed ? "lap:sr-only" : ""}>{label}</span>
      </Link>
    );
  });

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-70 flex w-[264px] flex-col border-r border-line bg-sidebar transition-[transform,visibility,width] duration-250 lap:visible lap:sticky lap:top-0 lap:h-dvh lap:translate-x-0 lap:shadow-none ${collapsed ? "lap:w-[72px]" : "lap:w-[248px]"} ${open ? "shadow-panel" : "invisible -translate-x-[106%]"}`}
    >
      <div className="flex h-[60px] shrink-0 items-center gap-[11px] overflow-hidden border-b border-line px-4 lap:px-[20px]">
        <Logo />
        <span className={`text-[15px] font-semibold tracking-[-.01em] ${collapsed ? "lap:hidden" : ""}`}>Cadence</span>
      </div>
      <nav aria-label="Main" className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 py-3.5">
        {links(MAIN_NAV)}
        <div className="mx-2 my-3 h-px shrink-0 bg-line" />
        {links(BOTTOM_NAV)}
      </nav>
      <div className="hidden border-t border-line px-3 py-2.5 lap:block">
        <button type="button" onClick={onCollapse} aria-expanded={!collapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className={`flex w-full items-center gap-[11px] rounded-[9px] px-3 py-[9px] text-[13px] text-fg-3 hover:bg-card-2 hover:text-fg ${collapsed ? "justify-center px-0" : ""}`}>
          <Icon name="chevronLeft" className={`transition-transform ${collapsed ? "rotate-180" : ""}`} />
          {!collapsed && "Collapse"}
        </button>
      </div>
    </aside>
  );
}
