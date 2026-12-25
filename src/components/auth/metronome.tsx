"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/components/motion/gsap";
import { Logo } from "@/components/ui/icons";

/** The logo, alive: its arm swings like a metronome. The two shadows stay where the beats fell. */
export function Metronome({ size }: { size: number }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      // From the resting place in the logo down to the last beat, and back.
      gsap.to("[data-arm]", { rotation: 48, svgOrigin: "240 272", duration: 0.9, ease: "sine.inOut", repeat: -1, yoyo: true, delay: 0.6 });
    });
  }, { scope: root });
  return <div ref={root}><Logo size={size} /></div>;
}
