import type { ReactNode } from "react";
import { Reveal } from "@/components/motion/reveal";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { GhostBeats } from "@/components/ui/ghost-beats";
import { Metronome } from "./metronome";

/** The brand on one side, the form on the other. Used by every screen outside the app shell. */
export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lap:grid-cols-[1.1fr_1fr]">
      <div className="relative flex flex-col justify-end overflow-hidden px-6 pt-12 pb-2 lap:justify-between lap:border-r lap:border-line lap:bg-sidebar lap:p-14">
        <div aria-hidden className="absolute -top-1/4 -left-1/4 size-[90%] rounded-full bg-[radial-gradient(circle,var(--accent-soft),transparent_70%)]" />
        <div className="relative flex flex-col items-center gap-4 lap:items-start lap:gap-9">
          <div className="lap:hidden"><Metronome size={64} /></div>
          <div className="hidden lap:block"><Metronome size={132} /></div>
          <div className="text-center lap:text-left">
            <p className="text-[19px] font-semibold tracking-[-.02em] lap:text-[15px] lap:text-fg-2">Cadence</p>
            <p className="mt-3 hidden max-w-[11ch] text-[clamp(40px,4.6vw,64px)] leading-[1.02] font-semibold tracking-[-.045em] lap:block">Feel the beat of your business.</p>
            <p className="mt-5 hidden max-w-[40ch] text-[15px] leading-relaxed text-fg-2 lap:block">Signups, traffic and revenue as one rhythm: see how fast it runs, which day is strongest, and when it changes.</p>
          </div>
        </div>
        <div className="relative hidden lap:block"><GhostBeats height={120} /></div>
      </div>
      <div className="relative grid justify-items-center px-4 pt-6 pb-16 lap:place-items-center lap:py-16">
        <div className="fixed top-4 right-4 lap:absolute"><ThemeToggle /></div>
        <Reveal className="w-full max-w-[380px]">
          <main className="rounded-2xl border border-line bg-card p-6 shadow-panel">{children}</main>
        </Reveal>
      </div>
    </div>
  );
}
