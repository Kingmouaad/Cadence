"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { searchCustomers } from "@/app/(app)/actions";
import { Icon, type IconName } from "@/components/ui/icons";
import { rangeParams, rangeQuery } from "@/lib/date-range";
import { BOTTOM_NAV, MAIN_NAV, usesRange } from "./navigation";
import { toggleTheme } from "./theme-toggle";

type Command = { id: string; label: string; hint: string; icon: IconName; run: () => void };
type Found = { q: string; rows: { id: string; name: string; email: string }[] };

const DELAY_MS = 200;

/** Ctrl+K (or ⌘K): jump to a screen, change the period, or find a user, without the mouse. */
export function CommandPalette() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      event.preventDefault();
      // Another dialog is asking something: answer that first.
      setOpen((now) => !now && !document.querySelector("dialog[open]"));
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Search or jump to" aria-keyshortcuts="Control+K Meta+K" className="flex h-[34px] items-center justify-center gap-2 rounded-[9px] text-[13px] text-fg-3 transition-colors hover:text-fg sm:w-44 sm:justify-start sm:border sm:border-line sm:bg-bg sm:px-2.5 sm:hover:border-line-strong lap:w-60">
        <Icon name="search" size={16} className="shrink-0" />
        <span className="hidden flex-1 text-left sm:block">Search…</span>
        <kbd className="hidden rounded-md border border-line px-1.5 font-sans text-[11px] sm:block">Ctrl K</kbd>
      </button>
      {open && <Palette onClose={() => setOpen(false)} />}
    </>
  );
}

/** Rendered only while open, so every opening starts empty. */
function Palette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const range = rangeQuery(rangeParams(Object.fromEntries(useSearchParams())));
  const listId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const [active, setActive] = useState(0);
  const [found, setFound] = useState<Found>({ q: "", rows: [] });
  const q = text.trim();

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  useEffect(() => {
    if (q.length < 2) return;
    let stale = false; // A slow old answer must not replace a newer one.
    const timer = setTimeout(async () => {
      const result = await searchCustomers(q).catch(() => null);
      if (!stale) setFound({ q, rows: result?.ok ? result.data : [] });
    }, DELAY_MS);
    return () => { stale = true; clearTimeout(timer); };
  }, [q]);

  const go = (href: string) => () => router.push(href);
  const periodPath = usesRange(pathname) ? pathname : "/overview";
  const fixed: Command[] = [
    ...[...MAIN_NAV, ...BOTTOM_NAV].map((item) => ({ id: item.href, label: item.label, hint: "Go to", icon: item.icon, run: go(item.usesRange ? `${item.href}${range}` : item.href) })),
    ...[7, 30, 90].map((days) => ({ id: `${days}d`, label: `Last ${days} days`, hint: "Period", icon: "calendar" as const, run: go(`${periodPath}?range=${days}d`) })),
    { id: "team", label: "Invite a teammate", hint: "Settings", icon: "users", run: go("/settings?tab=team") },
    { id: "api", label: "API keys", hint: "Settings", icon: "settings", run: go("/settings?tab=api") },
    { id: "theme", label: "Switch light or dark theme", hint: "Display", icon: "sun", run: toggleTheme },
  ];
  const words = q.toLowerCase().split(/\s+/);
  const searching = q.length >= 2 && found.q !== q;
  const commands: Command[] = [
    ...fixed.filter((c) => words.every((word) => `${c.hint} ${c.label}`.toLowerCase().includes(word))),
    ...(q.length >= 2 ? found.rows : []).map((row) => ({ id: row.id, label: row.name, hint: row.email, icon: "profile" as const, run: go(`/users/${row.id}`) })),
  ];
  const selected = Math.min(active, commands.length - 1);

  function choose(command?: Command) {
    if (!command) return;
    onClose();
    command.run();
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter" && !event.nativeEvent.isComposing) { event.preventDefault(); choose(commands[selected]); return; }
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step || commands.length === 0) return;
    event.preventDefault();
    const next = (selected + step + commands.length) % commands.length;
    setActive(next);
    document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" });
  }

  return (
    <dialog
      ref={dialog} aria-label="Search or jump to"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === dialog.current) onClose(); }}
      className="mx-auto mt-[12vh] mb-auto w-[calc(100%-32px)] max-w-[560px] overflow-hidden rounded-2xl border border-line-strong bg-card text-fg shadow-panel"
    >
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Icon name="search" size={17} className="shrink-0 text-fg-3" />
        <input
          autoFocus role="combobox" aria-expanded aria-controls={listId} aria-autocomplete="list"
          aria-activedescendant={commands.length ? `${listId}-${selected}` : undefined}
          aria-label="Search screens and users" placeholder="Go to a screen, or find a user…" maxLength={100}
          value={text} onChange={(event) => { setText(event.target.value); setActive(0); }} onKeyDown={onKeyDown}
          className="min-w-0 flex-1 bg-transparent py-4 text-[15px] outline-none"
        />
        <button type="button" onClick={onClose} className="rounded-md border border-line px-1.5 py-0.5 text-[11px] text-fg-3 hover:text-fg">Esc</button>
      </div>
      <ul id={listId} role="listbox" aria-label="Results" className="max-h-[min(380px,55vh)] overflow-y-auto p-2">
        {commands.map((command, i) => (
          <li
            key={command.id} id={`${listId}-${i}`} role="option" aria-selected={i === selected}
            onPointerMove={() => setActive(i)} onClick={() => choose(command)}
            className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-[10px] px-3 py-2 text-[13.5px] ${i === selected ? "bg-accent-soft text-fg" : "text-fg-2"}`}
          >
            <Icon name={command.icon} size={16} className="shrink-0 text-fg-3" />
            <span className="min-w-0 flex-1 truncate font-medium">{command.label}</span>
            <span className="max-w-[45%] truncate text-xs text-fg-3">{command.hint}</span>
          </li>
        ))}
      </ul>
      <p role="status" className="px-5 pb-4 text-[13px] text-fg-3 empty:hidden">{searching ? "Searching users…" : commands.length === 0 ? `Nothing matches “${q}”.` : ""}</p>
    </dialog>
  );
}
