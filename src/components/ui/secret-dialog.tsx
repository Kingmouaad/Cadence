"use client";

import { useState } from "react";
import { Button } from "./button";
import { Dialog } from "./dialog";
import { INPUT } from "./field";

type SecretDialogProps = { title: string; description: string; secret: string; onClose: () => void };

/** Shows a value that will never be shown again: a new API key or an invite link. */
export function SecretDialog({ title, description, secret, onClose }: SecretDialogProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
    } catch {
      setCopied(false); // Clipboard blocked: the text is selectable, so it can still be copied by hand.
    }
  }

  return (
    <Dialog title={title} onClose={onClose}>
      <p className="text-[13.5px] text-fg-2">{description}</p>
      <input readOnly value={secret} aria-label={title} onFocus={(event) => event.target.select()} className={`${INPUT} mt-3 font-mono text-xs`} />
      <div className="mt-5 flex justify-end gap-2">
        <Button onClick={copy}>{copied ? "Copied" : "Copy"}</Button>
        <Button variant="primary" onClick={onClose}>Done</Button>
      </div>
    </Dialog>
  );
}
