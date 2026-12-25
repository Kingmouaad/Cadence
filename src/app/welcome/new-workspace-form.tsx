"use client";

import Link from "next/link";
import type { FormEvent } from "react";
import { newWorkspace } from "@/app/(app)/actions";
import { Button, buttonClass } from "@/components/ui/button";
import { FormError, TextField } from "@/components/ui/field";
import { useAction } from "@/lib/use-action";

export function NewWorkspaceForm({ isFirst }: { isFirst: boolean }) {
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
        <p className="mt-1 text-[13.5px] text-fg-2">{isFirst ? "You are not in any workspace right now. Start a new one." : "A separate, private area with its own data, team and settings."}</p>
      </div>
      <TextField label="Workspace name" name="name" required maxLength={60} />
      <FormError>{error}</FormError>
      <Button type="submit" variant="primary" disabled={pending}>{pending ? "Creating…" : "Create workspace"}</Button>
      {!isFirst && <Link href="/overview" className={buttonClass("ghost")}>Cancel</Link>}
    </form>
  );
}
