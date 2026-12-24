"use client";

import type { ReactNode } from "react";
import { useAction } from "@/lib/use-action";
import type { ActionResult } from "@/server/errors";
import { Button } from "./button";
import { Dialog } from "./dialog";
import { FormError } from "./field";

type ConfirmDialogProps = {
  title: string;
  confirmLabel: string;
  onClose: () => void;
  action: () => Promise<ActionResult>;
  children: ReactNode;
};

/** "Are you sure?" for anything that deletes. It does not know what it deletes. */
export function ConfirmDialog({ title, confirmLabel, onClose, action, children }: ConfirmDialogProps) {
  const { run, pending, error } = useAction();
  return (
    <Dialog title={title} onClose={onClose}>
      <p className="text-[13.5px] text-fg-2">{children}</p>
      <div className="mt-2"><FormError>{error}</FormError></div>
      <div className="mt-5 flex justify-end gap-2">
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="danger" disabled={pending} onClick={() => run(action, onClose)}>{pending ? "Working…" : confirmLabel}</Button>
      </div>
    </Dialog>
  );
}
