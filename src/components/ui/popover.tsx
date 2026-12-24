"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/components/motion/gsap";

type PopoverProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Accessible name of the button. */
  label: string;
  button: ReactNode;
  buttonClassName: string;
  panelClassName: string;
  children: ReactNode;
};

/** A button with a panel under it. Closes on Escape, on an outside click, and when focus leaves. */
export function Popover({ open, onOpenChange, label, button, buttonClassName, panelClassName, children }: PopoverProps) {
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) onOpenChange(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      onOpenChange(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onOpenChange]);

  useGSAP(() => {
    if (!open) return;
    gsap.matchMedia().add(MOTION_OK, () => {
      gsap.from("[data-panel]", { y: -6, opacity: 0, duration: 0.18, ease: "power2.out", clearProps: "all" });
    });
  }, { dependencies: [open], scope: root, revertOnUpdate: true });

  return (
    <div
      ref={root}
      className="relative shrink-0"
      onBlur={(event) => { if (open && event.relatedTarget && !root.current?.contains(event.relatedTarget)) onOpenChange(false); }}
    >
      <button ref={trigger} type="button" aria-label={label} aria-expanded={open} onClick={() => onOpenChange(!open)} className={buttonClassName}>{button}</button>
      {open && (
        <div data-panel className={`absolute top-[calc(100%+8px)] z-50 rounded-[14px] border border-line bg-card shadow-panel ${panelClassName}`}>
          {children}
        </div>
      )}
    </div>
  );
}
