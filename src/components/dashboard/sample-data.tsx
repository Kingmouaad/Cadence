"use client";

import { useState } from "react";
import { addSampleData, removeSampleData } from "@/app/(app)/actions";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/field";
import { Icon } from "@/components/ui/icons";
import { useAction } from "@/lib/use-action";

export function AddSampleData({ workspaceName, canManage }: { workspaceName: string; canManage: boolean }) {
  const { run, pending, error } = useAction();
  return (
    <section className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-card px-5 py-20 text-center">
      <span className="flex size-[52px] items-center justify-center rounded-[14px] bg-card-2 text-fg-3"><Icon name="analytics" size={24} /></span>
      <h1 className="text-[15px] font-semibold">{workspaceName} has no data yet</h1>
      <p className="max-w-md text-[13px] text-fg-3">
        {canManage
          ? "Cadence does not collect live events in this version. Load sample data to explore every screen. It is labelled as sample data and you can remove it at any time."
          : "Ask an admin of this workspace to add data."}
      </p>
      {canManage && <Button variant="primary" disabled={pending} onClick={() => run(addSampleData)}>{pending ? "Loading sample data…" : "Load sample data"}</Button>}
      <FormError>{error}</FormError>
    </section>
  );
}

export function SampleDataBanner({ canManage }: { canManage: boolean }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-line bg-card px-3.5 py-2 text-[12.5px] text-fg-2">
      <span className="rounded-full bg-amber-soft px-2 py-0.5 text-[11px] font-semibold text-amber">Sample data</span>
      <span>These people and numbers are generated.</span>
      {canManage && <button type="button" className="ml-auto font-medium text-accent-2 hover:underline" onClick={() => setConfirming(true)}>Remove</button>}
      {confirming && (
        <ConfirmDialog title="Remove sample data" confirmLabel="Remove sample data" onClose={() => setConfirming(false)} action={removeSampleData}>
          Every generated user, session, payment and notification in this workspace will be deleted. Members, settings and API keys stay.
        </ConfirmDialog>
      )}
    </div>
  );
}
