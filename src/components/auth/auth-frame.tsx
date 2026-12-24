import type { ReactNode } from "react";
import { Reveal } from "@/components/motion/reveal";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { Logo } from "@/components/ui/icons";

/** Centered card on a quiet grid, used by every screen outside the app shell. */
export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden px-4 py-16">
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(var(--border)_1px,transparent_1px)] bg-size-[100%_64px] mask-[radial-gradient(ellipse_at_center,#000,transparent_70%)]" />
      <div className="absolute top-4 right-4"><ThemeToggle /></div>
      <Reveal className="relative w-full max-w-[380px]">
        <div className="mb-6 flex items-center justify-center gap-[11px] text-[17px] font-semibold tracking-[-.01em]"><Logo />Cadence</div>
        <main className="rounded-2xl border border-line bg-card p-6 shadow-panel">{children}</main>
      </Reveal>
    </div>
  );
}
