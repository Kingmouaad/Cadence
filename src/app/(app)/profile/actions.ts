"use server";

import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { avatarSchema, profileSchema } from "@/lib/validation";
import { setAvatar, updateProfile } from "@/server/account";
import { requireUser } from "@/server/context";
import { parse, toResult } from "@/server/errors";

export async function saveProfile(input: z.input<typeof profileSchema>) {
  return toResult(async () => {
    const user = await requireUser();
    await updateProfile(user.id, parse(profileSchema, input));
    revalidatePath("/", "layout");
  });
}

/** null removes the photo. */
export async function saveAvatar(image: string | null) {
  return toResult(async () => {
    const user = await requireUser();
    await setAvatar(user.id, image === null ? null : parse(avatarSchema, image));
    revalidatePath("/", "layout");
  });
}
