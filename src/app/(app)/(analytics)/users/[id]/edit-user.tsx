"use client";

import { type FormEvent, useState } from "react";
import type { CustomerStatus, Plan } from "@/generated/prisma/enums";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FormError, SelectField, TextField } from "@/components/ui/field";
import { PLAN_LABELS, STATUS_LABELS } from "@/lib/labels";
import { useAction } from "@/lib/use-action";
import { saveCustomer } from "../actions";

type EditUserProps = { id: string; name: string; email: string; plan: Plan; status: CustomerStatus };

export function EditUser({ id, name, email, plan, status }: EditUserProps) {
  const [open, setOpen] = useState(false);
  const { run, pending, error } = useAction();
  const close = () => setOpen(false);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run(() => saveCustomer({
      id,
      name: String(form.get("name")),
      email: String(form.get("email")),
      // The browser may send anything. The server action checks these against its Zod schema.
      plan: form.get("plan") as Plan,
      status: form.get("status") as CustomerStatus,
    }), close);
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>Edit</Button>
      {open && (
        <Dialog title="Edit user" onClose={close}>
          <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
            <TextField label="Full name" name="name" defaultValue={name} required maxLength={80} />
            <TextField label="Email" name="email" type="email" defaultValue={email} required />
            <SelectField label="Plan" name="plan" defaultValue={plan} hint="Changing the plan updates MRR from today.">
              {Object.entries(PLAN_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </SelectField>
            <SelectField label="Status" name="status" defaultValue={status}>
              {Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </SelectField>
            <FormError>{error}</FormError>
            <div className="mt-1 flex justify-end gap-2"><Button onClick={close}>Cancel</Button><Button type="submit" variant="primary" disabled={pending}>{pending ? "Saving…" : "Save changes"}</Button></div>
          </form>
        </Dialog>
      )}
    </>
  );
}
