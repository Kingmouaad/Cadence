"use client";

import Link from "next/link";
import { useState } from "react";
import { switchTo } from "@/app/(app)/actions";
import { Avatar } from "@/components/ui/avatar";
import { FormError } from "@/components/ui/field";
import { Icon } from "@/components/ui/icons";
import { Popover } from "@/components/ui/popover";
import { authClient } from "@/lib/auth-client";
import { useAction } from "@/lib/use-action";

type AccountMenuProps = {
  name: string;
  email: string;
  image?: string | null;
  workspaces: { id: string; name: string }[];
  activeWorkspaceId: string;
};

const ITEM = "flex w-full items-center gap-[9px] rounded-lg px-2.5 py-2 text-left text-[13px] text-fg-2 hover:bg-card-2 hover:text-fg";

export function AccountMenu({ name, email, image, workspaces, activeWorkspaceId }: AccountMenuProps) {
  const [open, setOpen] = useState(false);
  const [signOutFailed, setSignOutFailed] = useState(false);
  const { run, pending, error } = useAction();
  const close = () => setOpen(false);

  async function signOut() {
    setSignOutFailed(false);
    const { error: failed } = await authClient.signOut().catch(() => ({ error: true }));
    if (failed) return setSignOutFailed(true);
    // A full page load on purpose: it drops every screen the router cached for the signed-in person.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/sign-in");
  }

  return (
    <Popover
      open={open} onOpenChange={setOpen} label="Account"
      buttonClassName="flex items-center gap-2 rounded-full py-[3px] pr-1 pl-[3px] hover:bg-card-2"
      panelClassName="right-0 w-[232px] p-[7px]"
      button={<><Avatar name={name} image={image} size={31} /><Icon name="chevronDown" size={14} className="text-fg-3" /></>}
    >
      <div className="mb-1.5 border-b border-line px-2.5 pt-[9px] pb-2.5">
        <p className="truncate text-[13px] font-semibold">{name}</p>
        <p className="mt-px truncate text-xs text-fg-3">{email}</p>
      </div>
      {workspaces.length > 1 && (
        <div role="group" aria-label="Switch workspace" className="mb-1.5 max-h-40 overflow-y-auto border-b border-line pb-1.5">
          {workspaces.map((workspace) => {
            const active = workspace.id === activeWorkspaceId;
            return (
              <button key={workspace.id} type="button" className={ITEM} disabled={pending} aria-pressed={active} onClick={() => run(() => switchTo(workspace.id), close)}>
                <span className="min-w-0 flex-1 truncate">{workspace.name}</span>
                {active && <Icon name="check" size={14} className="text-accent-2" />}
              </button>
            );
          })}
        </div>
      )}
      <Link href="/welcome" className={ITEM} onClick={close}><Icon name="plus" size={15} />New workspace</Link>
      <Link href="/profile" className={ITEM} onClick={close}><Icon name="profile" size={15} />Profile</Link>
      <Link href="/settings" className={ITEM} onClick={close}><Icon name="settings" size={15} />Settings</Link>
      <div className="mx-1 my-1.5 h-px bg-line" />
      <button type="button" onClick={signOut} className="flex w-full items-center gap-[9px] rounded-lg px-2.5 py-2 text-[13px] text-down hover:bg-card-2"><Icon name="signOut" size={15} />Sign out</button>
      <FormError>{error || (signOutFailed && "Could not sign out. Please try again.")}</FormError>
    </Popover>
  );
}
