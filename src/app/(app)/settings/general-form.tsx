"use client";

import { type FormEvent, useState } from "react";
import { Card, CardTitle } from "@/components/ui/card";
import { SelectField, TextField } from "@/components/ui/field";
import { SaveBar } from "@/components/ui/save-bar";
import { useAction } from "@/lib/use-action";
import { TIMEZONES } from "@/lib/validation";
import { saveWorkspace } from "./actions";

type GeneralFormProps = { name: string; slug: string; timezone: string; canEdit: boolean };
type Timezone = (typeof TIMEZONES)[number]["value"];

export function GeneralForm({ name, slug, timezone, canEdit }: GeneralFormProps) {
  const { run, pending, error } = useAction();
  const [saved, setSaved] = useState(false);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run(() => saveWorkspace({
      name: String(form.get("name")), slug: String(form.get("slug")), timezone: form.get("timezone") as Timezone,
    }), () => setSaved(true));
  }

  return (
    <div className="max-w-[640px]">
      <Card>
        <CardTitle title="Workspace" hint={canEdit ? undefined : "Only admins can change these settings."} />
        <form onSubmit={onSubmit} onChange={() => setSaved(false)} className="mt-4">
          <fieldset disabled={!canEdit} className="flex min-w-0 flex-col gap-3.5">
            <TextField label="Workspace name" name="name" defaultValue={name} required maxLength={60} />
            <TextField label="URL" name="slug" prefix="cadence.app/" defaultValue={slug} required maxLength={40} />
            <SelectField label="Timezone" name="timezone" defaultValue={timezone} hint="Decides when a day starts and ends in every chart.">
              {TIMEZONES.map((zone) => <option key={zone.value} value={zone.value}>{zone.label}</option>)}
            </SelectField>
          </fieldset>
          <SaveBar pending={pending} saved={saved} error={error} disabled={!canEdit} />
        </form>
      </Card>
    </div>
  );
}
