import type { Metadata } from "next";
import { AuthFrame } from "@/components/auth/auth-frame";
import { buttonClass } from "@/components/ui/button";
import { ROLE_LABELS } from "@/lib/labels";
import { getSessionUser } from "@/server/context";
import { findInvitation } from "@/server/team";
import { AcceptInvite } from "./accept-invite";

export const metadata: Metadata = { title: "Invitation", referrer: "no-referrer" };

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [invitation, user] = await Promise.all([findInvitation(token), getSessionUser()]);
  if (!invitation) {
    return (
      <AuthFrame>
        <h1 className="text-[19px] font-semibold">Invitation not found</h1>
        <p className="mt-1 text-[13.5px] text-fg-2">The link has expired, was cancelled, or was already used. Ask for a new one.</p>
      </AuthFrame>
    );
  }
  const next = encodeURIComponent(`/invite/${token}`);
  return (
    <AuthFrame>
      <h1 className="text-[19px] font-semibold tracking-[-.02em]">Join {invitation.workspace.name}</h1>
      <p className="mt-1 mb-5 text-[13.5px] text-fg-2">{invitation.email} is invited as {ROLE_LABELS[invitation.role]}.</p>
      {user ? <AcceptInvite token={token} signedInAs={user.email} /> : (
        <div className="flex flex-col gap-2">
          <a href={`/sign-up?next=${next}`} className={buttonClass("primary")}>Create an account</a>
          <a href={`/sign-in?next=${next}`} className={buttonClass("ghost")}>I already have one</a>
        </div>
      )}
    </AuthFrame>
  );
}
