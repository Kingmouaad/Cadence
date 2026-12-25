"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBar, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { FormError, TextField } from "@/components/ui/field";
import { SecretDialog } from "@/components/ui/secret-dialog";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { useAction } from "@/lib/use-action";
import { createKey, revokeKey } from "./actions";

type Key = { id: string; name: string; display: string; created: string; lastUsed: string };

export function ApiKeysPanel({ keys, canManage }: { keys: Key[]; canManage: boolean }) {
  const [creating, setCreating] = useState(false);
  const [newKey, setNewKey] = useState("");
  const [revoking, setRevoking] = useState<Key | null>(null);

  return (
    <Card className="">
      <CardBar>
        <CardTitle title="API keys" hint="Keys give read access to your workspace data: GET /api/v1/overview" />
        {canManage && <Button variant="primary" onClick={() => setCreating(true)}>Create key</Button>}
      </CardBar>
      {keys.length === 0 ? <p className="px-[18px] py-10 text-center text-[13px] text-fg-3">No API keys yet.</p> : (
        <Table label="API keys" minWidth={640}>
          <thead><tr><Th>Name</Th><Th>Key</Th><Th>Created</Th><Th>Last used</Th><Th><span className="sr-only">Actions</span></Th></tr></thead>
          <tbody>
            {keys.map((key) => (
              <Tr key={key.id}>
                <Td className="font-medium">{key.name}</Td>
                <Td><code className="rounded-md border border-line bg-card-2 px-2 py-[3px] font-mono text-xs text-fg-2">{key.display}</code></Td>
                <Td muted label="Created">{key.created}</Td>
                <Td muted label="Last used">{key.lastUsed}</Td>
                <Td className="text-right">{canManage && <Button variant="ghostDanger" aria-label={`Revoke ${key.name}`} onClick={() => setRevoking(key)}>Revoke</Button>}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      )}
      {creating && <CreateKeyDialog onClose={() => setCreating(false)} onCreated={(key) => { setCreating(false); setNewKey(key); }} />}
      {newKey && (
        <SecretDialog
          title="Your new API key" secret={newKey} onClose={() => setNewKey("")}
          description="Copy it now and keep it somewhere safe. We store only a fingerprint of it, so nobody can show it to you again."
        />
      )}
      {revoking && (
        <ConfirmDialog title="Revoke key" confirmLabel="Revoke key" onClose={() => setRevoking(null)} action={() => revokeKey(revoking.id)}>
          Anything still using “{revoking.name}” will stop working immediately.
        </ConfirmDialog>
      )}
    </Card>
  );
}

function CreateKeyDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (key: string) => void }) {
  const { run, pending, error } = useAction();
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name"));
    run(() => createKey(name), onCreated);
  }
  return (
    <Dialog title="Create API key" onClose={onClose}>
      <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
        <TextField label="Name" name="name" placeholder="Production" hint="So you remember where it is used." required maxLength={40} />
        <FormError>{error}</FormError>
        <div className="flex justify-end gap-2"><Button onClick={onClose}>Cancel</Button><Button type="submit" variant="primary" disabled={pending}>{pending ? "Creating…" : "Create key"}</Button></div>
      </form>
    </Dialog>
  );
}
