"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { FormError, TextField } from "@/components/ui/field";
import { authClient } from "@/lib/auth-client";

const COPY = {
  "sign-in": { title: "Welcome back", hint: "Sign in to your workspace.", button: "Sign in", other: "New to Cadence?", otherHref: "/sign-up", otherLabel: "Create an account" },
  "sign-up": { title: "Create your account", hint: "You get your own workspace right away.", button: "Create account", other: "Already have an account?", otherHref: "/sign-in", otherLabel: "Sign in" },
} as const;

type AuthFormProps = { mode: keyof typeof COPY; next: string };

/** `next` must already be checked with safeNextPath on the server. */
export function AuthForm({ mode, next }: AuthFormProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const copy = COPY[mode];
  const isSignUp = mode === "sign-up";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const credentials = { email: String(form.get("email")).trim(), password: String(form.get("password")) };
    setPending(true);
    setError("");
    const result = await (isSignUp
      ? authClient.signUp.email({ ...credentials, name: String(form.get("name")).trim() })
      : authClient.signIn.email(credentials)
    ).catch(() => ({ error: { message: "Could not reach the server. Please try again." } }));
    if (result.error) {
      setError(result.error.message ?? "Something went wrong. Please try again.");
      setPending(false);
      return;
    }
    // A full page load, so the server renders everything with the new session cookie.
    window.location.assign(next);
  }

  return (
    <>
      <h1 className="text-[19px] font-semibold tracking-[-.02em]">{copy.title}</h1>
      <p className="mt-1 text-[13.5px] text-fg-2">{copy.hint}</p>
      {/* method="post" keeps the password out of the URL if the form is sent before JavaScript loads. */}
      <form method="post" onSubmit={onSubmit} className="mt-5 flex flex-col gap-3.5">
        {isSignUp && <TextField label="Full name" name="name" required maxLength={80} autoComplete="name" />}
        <TextField label="Email" name="email" type="email" required autoComplete="email" />
        <TextField label="Password" name="password" type="password" required minLength={isSignUp ? 8 : undefined} maxLength={128} autoComplete={isSignUp ? "new-password" : "current-password"} hint={isSignUp ? "At least 8 characters." : undefined} />
        <FormError>{error}</FormError>
        <Button type="submit" variant="primary" disabled={pending} className="mt-1 py-2.5">{pending ? "One moment…" : copy.button}</Button>
      </form>
      <p className="mt-5 text-center text-[13px] text-fg-2">
        {copy.other} <Link href={next === "/overview" ? copy.otherHref : `${copy.otherHref}?next=${encodeURIComponent(next)}`} className="font-medium text-accent-2 hover:underline">{copy.otherLabel}</Link>
      </p>
    </>
  );
}
