"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import type { ActionResult } from "@/server/errors";

/** Runs a server action from a component: keeps the pending flag and the error message in one place. */
export function useAction() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function run<T>(action: () => Promise<ActionResult<T>>, onSuccess?: (data: T) => void) {
    setError("");
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) onSuccess?.(result.data);
        else setError(result.error);
      } catch (cause) {
        unstable_rethrow(cause); // Redirects travel as errors in Next.js. Let them through.
        setError("Something went wrong. Please try again.");
      }
    });
  }

  return { run, pending, error };
}
