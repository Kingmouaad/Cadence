"use client";

import { useEffect, useRef, useState } from "react";
import { INPUT } from "@/components/ui/field";
import { Icon } from "@/components/ui/icons";

const DELAY_MS = 250;

/** Waits until typing pauses, so the server gets one search instead of one per letter. */
export function UserSearch({ value, onSearch }: { value: string; onSearch: (text: string) => void }) {
  const [text, setText] = useState(value);
  const [applied, setApplied] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // The URL changed from outside ("Clear filters", the back button): show its value.
  if (value !== applied) {
    setApplied(value);
    if (value !== text.trim()) setText(value);
  }
  useEffect(() => () => clearTimeout(timer.current), []);

  function onChange(next: string) {
    setText(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onSearch(next.trim()), DELAY_MS);
  }

  return (
    <div className="relative min-w-[170px] flex-[1_1_100%] sm:flex-[0_1_268px]">
      <Icon name="search" size={15} className="pointer-events-none absolute top-1/2 left-[11px] -translate-y-1/2 text-fg-3" />
      <input type="search" aria-label="Search name or email" placeholder="Search name or email" maxLength={100} value={text} onChange={(event) => onChange(event.target.value)} className={`${INPUT} py-2 pl-[33px] text-[13px]`} />
    </div>
  );
}
