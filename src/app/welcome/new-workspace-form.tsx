"use client";

import type { FormEvent } from "react";
import { newWorkspace } from "@/app/(app)/actions";
import { Button } from "@/components/ui/button";
import { FormError, TextField } from "@/components/ui/field";
import { useAction } from "@/lib/use-action";

export function NewWorkspaceForm() {
  const { run, pending, error } = useAction();
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name"));
    run(() => newWorkspace(name));
  }
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
      <div>
        <h1 className="text-[19px] font-semibold tracking-[-.02em]">Create a workspace</h1>
        <p className="mt-1 text-[13.5px] text-fg-2">You are not in any workspace right now. Start a new one.</p>
      </div>
      <TextField label="Workspace name" name="name" required maxLength={60} />
      <FormError>{error}</FormError>
      <Button type="submit" variant="primary" disabled={pending}>{pending ? "Creating…" : "Create workspace"}</Button>
    </form>
  );
}
