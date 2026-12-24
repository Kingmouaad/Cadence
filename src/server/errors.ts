import type { z } from "zod";

/** An error whose message is safe and useful to show to the person using the app. */
export class UserError extends Error {}

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };

/** Runs a server action body and turns expected problems into a message for the form. */
export async function toResult<T>(work: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await work() };
  } catch (error) {
    if (error instanceof UserError) return { ok: false, error: error.message };
    throw error; // Real bugs and Next.js redirects must not be swallowed.
  }
}

export function parse<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (!result.success) throw new UserError(result.error.issues[0].message);
  return result.data;
}

export function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}
