import type { Metadata } from "next";
import { Reveal } from "@/components/motion/reveal";
import { DemoTag } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { ROLE_LABELS } from "@/lib/labels";
import { getProfile } from "@/server/account";
import { requireWorkspace } from "@/server/context";
import { AvatarForm } from "./avatar-form";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Profile" };

const PROVIDERS = [
  { tile: "G", name: "Google", description: "Sign-in and calendar sync" },
  { tile: "GH", name: "GitHub", description: "Link commits and deploys" },
  { tile: "S", name: "Slack", description: "Alerts in your channels" },
];

export default async function ProfilePage() {
  const { userId, role, workspaceName } = await requireWorkspace();
  const { image, ...profile } = await getProfile(userId);
  return (
    <>
      <PageHeader title="Profile" subtitle="Manage your personal account" />
      <Reveal className="flex max-w-[820px] flex-col gap-4">
        <AvatarForm name={profile.name} image={image} />
        <ProfileForm {...profile} role={`${ROLE_LABELS[role]} in ${workspaceName}`} />
        <Card className="px-[22px] py-2">
          <div className="flex items-center gap-2.5 pt-3.5 pb-1.5"><CardTitle title="Connected accounts" /><DemoTag /></div>
          <p className="pb-3 text-[12.5px] text-fg-3">These services are not integrated in this version.</p>
          {PROVIDERS.map(({ tile, name, description }) => (
            <div key={name} className="flex items-center gap-3.5 border-t border-line py-3.5">
              <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-line bg-card-2 text-xs font-semibold text-fg-2">{tile}</span>
              <div className="min-w-0 flex-1"><p className="text-[13.5px] font-medium">{name}</p><p className="mt-px text-[12.5px] text-fg-3">{description}</p></div>
              <Button disabled aria-label={`Connect ${name} (not available)`}>Connect</Button>
            </div>
          ))}
        </Card>
      </Reveal>
    </>
  );
}
