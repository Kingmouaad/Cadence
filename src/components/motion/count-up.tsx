"use client";

import { useRef } from "react";
import { formatInt, formatMoney } from "@/lib/format";
import { gsap, MOTION_OK, useGSAP } from "./gsap";

/** The server renders the final number. The animation only plays over it, so it is right even without JS. */
export function CountUp({ value, money = false }: { value: number; money?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  const format = money ? formatMoney : formatInt;

  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      const counter = { value: shown.current };
      gsap.to(counter, {
        value, duration: 0.9, ease: "power2.out",
        onUpdate: () => { if (ref.current) ref.current.textContent = format(counter.value); },
        onComplete: () => { shown.current = value; },
      });
      // If we leave early, put the true number back.
      return () => { if (ref.current) ref.current.textContent = format(value); };
    });
  }, { dependencies: [value], revertOnUpdate: true });

  return <span ref={ref}>{format(value)}</span>;
}
