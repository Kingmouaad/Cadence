"use client";

import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";

/**
 * What every readable chart shares: its real width, and which point is being read by mouse, finger or arrow keys.
 * How many points there are may depend on the width. `indexAt` turns a horizontal position into a point number.
 */
export function useChartCursor(countAt: (width: number) => number, indexAt: (x: number, width: number) => number) {
  const root = useRef<HTMLDivElement>(null);
  // 780 is the design width. After mounting we measure, so text keeps its real size on phones.
  const [width, setWidth] = useState(780);
  const [active, setActive] = useState<number | null>(null);
  const last = countAt(width) - 1;
  const clamp = (i: number) => Math.min(last, Math.max(0, i));
  // The series can get shorter while a point is active (range change), so never trust the old index.
  const index = active === null ? null : clamp(active);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, Math.round(entry.contentRect.width))));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const read = (event: PointerEvent<SVGSVGElement>) =>
    setActive(clamp(indexAt(event.clientX - event.currentTarget.getBoundingClientRect().left, width)));

  return {
    root, width, index,
    /** For the focusable wrapper. */
    keys: {
      onKeyDown(event: KeyboardEvent) {
        const current = index ?? last;
        const target = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: last }[event.key];
        if (target === undefined) return;
        event.preventDefault();
        setActive(clamp(target));
      },
      onBlur: () => setActive(null),
    },
    /** For the <svg>. A finger leaves the value on screen after it lifts; a mouse takes it away. */
    pointer: {
      onPointerDown: read,
      onPointerMove: read,
      onPointerLeave: (event: PointerEvent) => { if (event.pointerType === "mouse") setActive(null); },
    },
  };
}
