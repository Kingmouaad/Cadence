"use client";

import { type FormEvent, type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FormError, SelectField, TextField } from "@/components/ui/field";
import { useAction } from "@/lib/use-action";
import type { ActionResult } from "@/server/errors";
import { removeWorkspace, transferOwnership } from "./actions";

type Candidate = { id: string; name: string; email: string };
type DangerPanelProps = { workspaceName: string; canTransfer: boolean; canDelete: boolean; candidates: Candidate[] };

export function DangerPanel({ workspaceName, canTransfer, canDelete, candidates }: DangerPanelProps) {
  const [open, setOpen] = useState<"transfer" | "delete" | null>(null);
  const close = () => setOpen(null);

  return (
    <div className="max-w-[640px]">
      <section className="rounded-2xl border border-down/45 bg-card px-[22px] py-2">
        <DangerRow title="Transfer ownership" description={!canTransfer ? "Only the owner can do this." : candidates.length ? "Hand this workspace to another member." : "Invite a member first."}>
          <Button disabled={!canTransfer || candidates.length === 0} onClick={() => setOpen("transfer")}>Transfer</Button>
        </DangerRow>
        <div className="h-px bg-line" />
        <DangerRow title="Delete workspace" description={canDelete ? `Permanently delete ${workspaceName} and all its data. This cannot be undone.` : "Only the owner can do this."}>
          <Button variant="danger" disabled={!canDelete} onClick={() => setOpen("delete")}>Delete workspace</Button>
        </DangerRow>
      </section>

      {open === "transfer" && (
        <TypeNameDialog title="Transfer ownership" confirmLabel="Transfer" workspaceName={workspaceName} onClose={close} action={(form) => transferOwnership(String(form.get("member")), String(form.get("name")))}>
          <SelectField label="New owner" name="member" hint="You will become an admin.">
            {candidates.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.email})</option>)}
          </SelectField>
        </TypeNameDialog>
      )}
      {open === "delete" && (
        <TypeNameDialog title="Delete workspace" confirmLabel="Delete forever" workspaceName={workspaceName} onClose={close} action={(form) => removeWorkspace(String(form.get("name")))}>
          <p className="text-[13.5px] text-fg-2">Every user, session, payment, member and API key in {workspaceName} will be deleted for everyone. There is no way back.</p>
        </TypeNameDialog>
      )}
    </div>
  );
}

function DangerRow({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3.5 py-4">
      <div className="min-w-0 flex-1 basis-52"><p className="text-[13.5px] font-medium">{title}</p><p className="mt-0.5 text-[12.5px] text-fg-3">{description}</p></div>
      {children}
    </div>
  );
}

type TypeNameDialogProps = {
  title: string;
  confirmLabel: string;
  workspaceName: string;
  onClose: () => void;
  action: (form: FormData) => Promise<ActionResult>;
  children: ReactNode;
};

/** The person must type the workspace name. The server checks the name again. */
function TypeNameDialog({ title, confirmLabel, workspaceName, onClose, action, children }: TypeNameDialogProps) {
  const { run, pending, error } = useAction();
  const [typed, setTyped] = useState("");
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run(() => action(form), onClose);
  }
  return (
    <Dialog title={title} onClose={onClose}>
      <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
        {children}
        <TextField label={`Type "${workspaceName}" to confirm`} name="name" autoComplete="off" value={typed} onChange={(event) => setTyped(event.target.value)} />
        <FormError>{error}</FormError>
        <div className="flex justify-end gap-2"><Button onClick={onClose}>Cancel</Button><Button type="submit" variant="danger" disabled={pending || typed.trim() !== workspaceName}>{pending ? "Working…" : confirmLabel}</Button></div>
      </form>
    </Dialog>
  );
}
