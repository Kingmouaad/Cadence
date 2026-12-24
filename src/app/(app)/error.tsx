"use client";

import { Button } from "@/components/ui/button";

export default function ErrorScreen({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="grid justify-items-center gap-3 rounded-2xl border border-line bg-card px-5 py-16 text-center">
      <h1 className="text-[15px] font-semibold">This screen could not be loaded</h1>
      <p className="text-[13px] text-fg-3">Your data is safe. Check that the database is running, then try again.</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
