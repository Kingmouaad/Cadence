"use client";

import { type ReactNode, useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "./gsap";

type RevealProps = { children: ReactNode; className?: string };

/**
 * Page entrance: direct children rise in one after another, and any [data-bar] inside grows.
 * Server components can use it freely because it only wraps their finished markup.
 */
export function Reveal({ children, className }: RevealProps) {
  const root = useRef<HTMLDivElement>(null);

  // useGSAP is a layout effect with cleanup: it reverts every tween made here when we unmount.
  useGSAP(() => {
    const element = root.current;
    if (!element) return;
    gsap.matchMedia().add(MOTION_OK, () => {
      gsap.from(element.children, { y: 14, opacity: 0, duration: 0.45, stagger: 0.06, ease: "power2.out", clearProps: "transform,opacity" });
      const bars = element.querySelectorAll("[data-bar]");
      if (bars.length) gsap.from(bars, { scaleX: 0, duration: 0.8, stagger: 0.03, delay: 0.15, ease: "power3.out", clearProps: "transform" });
    });
    element.dataset.reveal = "done";
  }, { scope: root });

  return <div ref={root} data-reveal="waiting" suppressHydrationWarning className={className}>{children}</div>;
}
