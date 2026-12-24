import "server-only";
import { headers } from "next/headers";
import type { PreferenceKey } from "@/lib/validation";
import { auth } from "./auth";
import { db } from "./db";
import { isUniqueViolation, UserError } from "./errors";

/** The person's own settings: profile, photo, notification choices. */

export function getProfile(userId: string) {
  return db.user.findUniqueOrThrow({
    where: { id: userId }, select: { name: true, email: true, company: true, image: true },
  });
}

type ProfileUpdate = { name: string; email: string; company: string; password: string };

export async function updateProfile(userId: string, { password, ...profile }: ProfileUpdate): Promise<void> {
  const { email } = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { email: true } });
  // The email is the login. Someone at an unlocked laptop must not be able to take over the account.
  if (profile.email !== email) {
    const valid = await auth.api
      .verifyPassword({ body: { password }, headers: await headers() })
      .then((result) => result.status, () => false);
    if (!valid) throw new UserError("Enter your current password to change your email.");
  }
  try {
    await db.user.update({ where: { id: userId }, data: profile });
  } catch (error) {
    if (isUniqueViolation(error)) throw new UserError("That email cannot be used.");
    throw error;
  }
}

export async function setAvatar(userId: string, image: string | null): Promise<void> {
  await db.user.update({ where: { id: userId }, data: { image } });
}

const DEFAULT_PREFERENCES: Record<PreferenceKey, boolean> = {
  productUpdates: true, weeklyReport: true, mentions: true, comments: false, security: true, marketing: false,
};

export async function getPreferences(userId: string): Promise<Record<PreferenceKey, boolean>> {
  return (await db.notificationPreference.findUnique({ where: { userId }, omit: { userId: true } })) ?? DEFAULT_PREFERENCES;
}

export async function setPreference(userId: string, key: PreferenceKey, on: boolean): Promise<void> {
  const data = { [key]: on };
  await db.notificationPreference.upsert({ where: { userId }, create: { userId, ...data }, update: data });
}
