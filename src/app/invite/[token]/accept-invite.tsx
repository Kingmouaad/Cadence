"use client";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { useAction } from "@/lib/use-action";
import { accept } from "./actions";

export function AcceptInvite({ token, signedInAs }: { token: string; signedInAs: string }) {
  const { run, pending, error } = useAction();
  return (
    <div className="flex flex-col gap-3">
      <Button variant="primary" disabled={pending} onClick={() => run(() => accept(token))}>{pending ? "Joining…" : "Accept invitation"}</Button>
      <p className="text-center text-xs text-fg-3">Signed in as {signedInAs}</p>
      <FormError>{error}</FormError>
    </div>
  );
}
