"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/server/context";
import { toResult } from "@/server/errors";
import { acceptInvitation } from "@/server/team";

export async function accept(token: string) {
  return toResult(async () => {
    const user = await requireUser();
    await acceptInvitation(String(token), user.id, user.email);
    revalidatePath("/", "layout");
    redirect("/overview");
  });
}
