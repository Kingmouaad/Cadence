"use client";

import { type FormEvent, useState } from "react";
import { Card, CardTitle } from "@/components/ui/card";
import { TextField } from "@/components/ui/field";
import { SaveBar } from "@/components/ui/save-bar";
import { useAction } from "@/lib/use-action";
import { saveProfile } from "./actions";

type ProfileFormProps = { name: string; email: string; company: string; role: string };

export function ProfileForm({ name, email, company, role }: ProfileFormProps) {
  const { run, pending, error } = useAction();
  const [saved, setSaved] = useState(false);
  const [typedEmail, setTypedEmail] = useState(email);
  const emailChanged = typedEmail.trim().toLowerCase() !== email;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run(() => saveProfile({
      name: String(form.get("name")), email: typedEmail, company: String(form.get("company")), password: String(form.get("password") ?? ""),
    }), () => setSaved(true));
  }

  return (
    <Card>
      <CardTitle title="Details" />
      <form onSubmit={onSubmit} onChange={() => setSaved(false)} className="mt-4">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <TextField label="Full name" name="name" defaultValue={name} required maxLength={80} autoComplete="name" />
          <TextField label="Email" type="email" value={typedEmail} onChange={(event) => setTypedEmail(event.target.value)} required autoComplete="email" />
          <TextField label="Role" value={role} disabled hint="An admin can change roles in Settings → Team." />
          <TextField label="Company" name="company" defaultValue={company} maxLength={80} autoComplete="organization" />
          {emailChanged && <TextField label="Current password" name="password" type="password" required autoComplete="current-password" hint="Needed because your email is how you sign in." />}
        </div>
        <SaveBar pending={pending} saved={saved} error={error} />
      </form>
    </Card>
  );
}
