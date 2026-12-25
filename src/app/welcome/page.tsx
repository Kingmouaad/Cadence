import type { Metadata } from "next";
import { AuthFrame } from "@/components/auth/auth-frame";
import { requireUser } from "@/server/context";
import { listWorkspaces } from "@/server/workspaces";
import { NewWorkspaceForm } from "./new-workspace-form";

export const metadata: Metadata = { title: "New workspace" };

/** For a second workspace, and where people land when they have none left: they deleted it, or were removed from it. */
export default async function WelcomePage() {
  const user = await requireUser();
  const isFirst = (await listWorkspaces(user.id)).length === 0;
  return <AuthFrame><NewWorkspaceForm isFirst={isFirst} /></AuthFrame>;
}
