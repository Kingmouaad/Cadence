"use client";

import { type ReactNode, useEffect, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { Sidebar } from "./sidebar";

type AppShellProps = { topbar: ReactNode; children: ReactNode };

/** Owns one thing: whether the sidebar is collapsed (desktop) or open (mobile). Content comes in as slots. */
export function AppShell({ topbar, children }: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="relative flex min-h-dvh">
      <a href="#content" className="sr-only z-90 rounded-lg bg-accent px-3 py-2 text-sm text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
      <Sidebar collapsed={collapsed} open={open} onCollapse={() => setCollapsed(!collapsed)} onNavigate={() => setOpen(false)} />
      {open && <div aria-hidden onClick={() => setOpen(false)} className="fixed inset-0 z-60 bg-black/50 backdrop-blur-[2px] lap:hidden" />}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex min-h-[60px] flex-wrap items-center gap-x-2 border-b border-line bg-(--bg-elev) px-4 backdrop-blur-lg sm:gap-x-3 sm:px-5">
          <button type="button" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)} className="flex size-[34px] items-center justify-center rounded-[9px] text-fg-2 hover:bg-card-2 hover:text-fg lap:hidden">
            <Icon name="menu" />
          </button>
          {topbar}
        </header>
        <main id="content" tabIndex={-1} className="min-w-0 flex-1 px-4 pt-5 pb-12 outline-none lap:px-[30px] lap:pt-[26px] lap:pb-14">{children}</main>
      </div>
    </div>
  );
}
