"use client";

import { useState } from "react";
import { markRead } from "@/app/(app)/actions";
import type { Tone } from "@/generated/prisma/enums";
import { Icon } from "@/components/ui/icons";
import { Popover } from "@/components/ui/popover";
import { useAction } from "@/lib/use-action";

type Item = { id: string; title: string; tone: Tone; time: string };
const DOTS: Record<Tone, string> = { GOOD: "bg-up", INFO: "bg-accent", BAD: "bg-down" };

export function NotificationsMenu({ items, hasUnread }: { items: Item[]; hasUnread: boolean }) {
  const [open, setOpen] = useState(false);
  const { run } = useAction();

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (next && hasUnread) run(markRead);
  }

  return (
    <Popover
      open={open} onOpenChange={onOpenChange}
      label={hasUnread ? "Notifications, new items" : "Notifications"}
      buttonClassName="flex size-[34px] items-center justify-center rounded-[9px] text-fg-2 transition-colors hover:bg-card-2 hover:text-fg"
      panelClassName="-right-12 w-[300px] overflow-hidden sm:right-0"
      button={<span className="relative"><Icon name="bell" size={17} />{hasUnread && <span className="absolute -top-0.5 -right-0.5 size-[7px] rounded-full bg-accent" />}</span>}
    >
      <p className="border-b border-line px-3.5 py-3 text-[13px] font-semibold">Notifications</p>
      {items.length === 0 && <p className="px-3.5 py-6 text-center text-[13px] text-fg-3">You are all caught up.</p>}
      <ul>
        {items.map((item) => (
          <li key={item.id} className="flex gap-2.5 border-b border-line px-3.5 py-[11px] last:border-0">
            <span className={`mt-[5px] size-2 shrink-0 rounded-full ${DOTS[item.tone]}`} />
            <div className="min-w-0">
              <p className="text-[13px] font-medium">{item.title}</p>
              <p className="mt-px text-xs text-fg-3">{item.time}</p>
            </div>
          </li>
        ))}
      </ul>
    </Popover>
  );
}
