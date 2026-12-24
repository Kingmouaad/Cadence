"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/components/motion/gsap";
import { Icon } from "./icons";

type DialogProps = { title: string; onClose: () => void; children: ReactNode };

/**
 * Render it to open it. The native <dialog> gives us the focus trap, Escape and the backdrop for free.
 */
export function Dialog({ title, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      gsap.from(ref.current, { y: 16, scale: 0.98, opacity: 0, duration: 0.25, ease: "power2.out", clearProps: "all" });
    });
  }, { scope: ref });

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === ref.current) onClose(); }}
      className="m-auto w-[calc(100%-32px)] max-w-[440px] rounded-2xl border border-line bg-card text-fg shadow-panel"
    >
      <div className="p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-fg-3 hover:bg-card-2 hover:text-fg"><Icon name="close" size={16} /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
