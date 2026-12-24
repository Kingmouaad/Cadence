"use client";

import { Card } from "@/components/ui/card";
import { FormError } from "@/components/ui/field";
import { useAction } from "@/lib/use-action";
import type { PreferenceKey } from "@/lib/validation";
import { savePreference } from "./actions";

const ROWS: { key: PreferenceKey; title: string; description: string }[] = [
  { key: "productUpdates", title: "Product updates", description: "New features and improvements" },
  { key: "weeklyReport", title: "Weekly report", description: "Key metrics summary every Monday" },
  { key: "mentions", title: "Mentions", description: "When a teammate mentions you" },
  { key: "comments", title: "Comments", description: "Replies to your comments" },
  { key: "security", title: "Security alerts", description: "Sign-ins from new devices" },
  { key: "marketing", title: "Marketing", description: "Tips, offers, and announcements" },
];

export function NotificationsPanel({ preferences }: { preferences: Record<PreferenceKey, boolean> }) {
  return (
    <div className="max-w-[640px]">
      <Card className="px-[22px] py-2">
        <p className="py-3 text-[12.5px] text-fg-3">Your choices are saved, but email is not connected in this version, so nothing is sent.</p>
        {ROWS.map((row) => <PreferenceRow key={row.key} preference={row.key} title={row.title} description={row.description} on={preferences[row.key]} />)}
      </Card>
    </div>
  );
}

type PreferenceRowProps = { preference: PreferenceKey; title: string; description: string; on: boolean };

function PreferenceRow({ preference, title, description, on }: PreferenceRowProps) {
  const { run, pending, error } = useAction();
  // While saving, show where the switch is going. If saving fails it falls back to the stored value.
  const shown = pending ? !on : on;
  return (
    <div className="flex items-center gap-3.5 border-t border-line py-[15px]">
      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] font-medium">{title}</p>
        <p className="mt-0.5 text-[12.5px] text-fg-3">{description}</p>
        <FormError>{error}</FormError>
      </div>
      <button
        type="button" role="switch" aria-checked={shown} aria-label={title} disabled={pending}
        onClick={() => run(() => savePreference({ key: preference, on: !on }))}
        className={`relative h-[22px] w-[38px] shrink-0 rounded-full transition-colors ${shown ? "bg-accent" : "bg-line-strong"}`}
      >
        <span className={`absolute top-0.5 left-0.5 size-[18px] rounded-full bg-white shadow transition-transform ${shown ? "translate-x-4" : ""}`} />
      </button>
    </div>
  );
}
