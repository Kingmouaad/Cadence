"use client";

import { type FormEvent, useState } from "react";
import type { Role } from "@/generated/prisma/enums";
import { Avatar } from "@/components/ui/avatar";
import { RoleBadge, StatusDot } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { Card, CardBar } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError, INPUT } from "@/components/ui/field";
import { SecretDialog } from "@/components/ui/secret-dialog";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { ROLE_LABELS } from "@/lib/labels";
import { ASSIGNABLE_ROLES } from "@/lib/permissions";
import { useAction } from "@/lib/use-action";
import { cancelInvite, invite, remove, setRole } from "./actions";

type Member = { id: string; name: string; email: string; image: string | null; role: Role; canEdit: boolean };
type Invitation = { id: string; email: string; role: Role; expired: boolean };
type TeamPanelProps = { members: Member[]; invitations: Invitation[]; canManage: boolean };

const roleOptions = ASSIGNABLE_ROLES.map((role) => <option key={role} value={role}>{ROLE_LABELS[role]}</option>);

export function TeamPanel({ members, invitations, canManage }: TeamPanelProps) {
  const { run, pending, error } = useAction();
  const [removing, setRemoving] = useState<Member | null>(null);

  return (
    <Card className="">
      <CardBar>
        <h2 className="text-[15px] font-semibold tracking-[-.01em]">Members<span className="ml-2 font-medium text-fg-3">{members.length + invitations.length}</span></h2>
        {canManage && <InviteForm />}
      </CardBar>
      <div className="px-[18px] empty:hidden"><FormError>{error}</FormError></div>
      <Table label="Members" minWidth={620}>
        <thead><tr><Th>Member</Th><Th>Role</Th><Th>Status</Th><Th><span className="sr-only">Actions</span></Th></tr></thead>
        <tbody>
          {members.map((member) => (
            <Tr key={member.id}>
              <Td><Person name={member.name} email={member.email} image={member.image} /></Td>
              <Td>
                {member.canEdit ? (
                  <select aria-label={`Role of ${member.name}`} className={`${INPUT} w-auto! py-1.5 text-[13px]`} value={member.role} disabled={pending} onChange={(event) => { const role = event.target.value; run(() => setRole(member.id, role)); }}>{roleOptions}</select>
                ) : <RoleBadge role={member.role} />}
              </Td>
              <Td><StatusDot status="ACTIVE" /></Td>
              <Td className="text-right">{member.canEdit && <Button variant="ghostDanger" onClick={() => setRemoving(member)}>Remove</Button>}</Td>
            </Tr>
          ))}
          {invitations.map((invitation) => (
            <Tr key={invitation.id}>
              <Td><Person name={invitation.email} /></Td>
              <Td><RoleBadge role={invitation.role} /></Td>
              <Td>{invitation.expired ? <span className="text-fg-3">Link expired</span> : <StatusDot status="INVITED" />}</Td>
              <Td className="text-right">{canManage && <Button variant="ghostDanger" disabled={pending} onClick={() => run(() => cancelInvite(invitation.id))}>Cancel invite</Button>}</Td>
            </Tr>
          ))}
        </tbody>
      </Table>
      {removing && (
        <ConfirmDialog title="Remove member" confirmLabel="Remove" onClose={() => setRemoving(null)} action={() => remove(removing.id)}>
          {removing.name} will lose access to this workspace straight away.
        </ConfirmDialog>
      )}
    </Card>
  );
}

function Person({ name, email, image }: { name: string; email?: string; image?: string | null }) {
  return (
    <div className="flex items-center gap-[11px]">
      <Avatar name={name} image={image} />
      <div><p className="font-medium">{name}</p>{email && <p className="text-xs text-fg-3">{email}</p>}</div>
    </div>
  );
}

function InviteForm() {
  const { run, pending, error } = useAction();
  const [link, setLink] = useState<{ email: string; url: string } | null>(null);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const email = String(form.get("email"));
    run(() => invite({ email, role: form.get("role") as (typeof ASSIGNABLE_ROLES)[number] }), (path) => {
      setLink({ email, url: `${window.location.origin}${path}` });
      element.reset();
    });
  }

  return (
    <>
      <form onSubmit={onSubmit} className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:flex-1 sm:justify-end">
        <input name="email" type="email" required aria-label="Email to invite" placeholder="teammate@company.com" className={`${INPUT} w-auto! min-w-40 flex-1 text-[13px] sm:max-w-60`} />
        <select name="role" aria-label="Role for the new member" defaultValue="MEMBER" className={`${INPUT} w-auto! text-[13px]`}>{roleOptions}</select>
        <Button type="submit" variant="primary" disabled={pending}>{pending ? "Inviting…" : "Invite member"}</Button>
        <FormError>{error}</FormError>
      </form>
      {link && (
        <SecretDialog
          title="Invite link" secret={link.url} onClose={() => setLink(null)}
          description={`Cadence does not send email in this version, so send this link to ${link.email} yourself. It works once, for that address only, for 7 days. It will not be shown again.`}
        />
      )}
    </>
  );
}
