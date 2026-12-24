import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthFrame } from "@/components/auth/auth-frame";
import { requireUser } from "@/server/context";
import { listWorkspaces } from "@/server/workspaces";
import { NewWorkspaceForm } from "./new-workspace-form";

export const metadata: Metadata = { title: "New workspace" };

/** Where people land when they have no workspace left: they deleted it, or were removed from it. */
export default async function WelcomePage() {
  const user = await requireUser();
  if ((await listWorkspaces(user.id)).length > 0) redirect("/overview");
  return <AuthFrame><NewWorkspaceForm /></AuthFrame>;
}
