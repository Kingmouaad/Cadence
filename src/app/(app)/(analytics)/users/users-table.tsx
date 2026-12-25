"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { CustomerStatus, Plan } from "@/generated/prisma/enums";
import { Avatar } from "@/components/ui/avatar";
import { PlanBadge, StatusDot } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormError, INPUT } from "@/components/ui/field";
import { Icon } from "@/components/ui/icons";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { type CustomerQuery, customerQueryString, DEFAULT_CUSTOMER_QUERY, nextSort, type SortKey } from "@/lib/customer-query";
import { formatInt } from "@/lib/format";
import { useAction } from "@/lib/use-action";
import { exportCustomers } from "./actions";
import { Pagination } from "./pagination";
import { UserFilter } from "./user-filter";
import { UserSearch } from "./user-search";

type Row = { id: string; name: string; email: string; plan: Plan; status: CustomerStatus; signedUp: string };
type UsersTableProps = { rows: Row[]; query: CustomerQuery; total: number; pages: number; pageSize: number; canExport: boolean };

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: "name", label: "User" }, { key: "email", label: "Email" }, { key: "plan", label: "Plan" },
  { key: "signup", label: "Signed up" }, { key: "status", label: "Status" },
];

function downloadCsv(csv: string) {
  // The BOM tells Excel the file is UTF-8, so accents survive.
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: "cadence-users.csv" });
  link.click();
  URL.revokeObjectURL(url);
}

/** Filters, sorting and page live in the URL. Only the ticked rows are local state. */
export function UsersTable({ rows, query, total, pages, pageSize, canExport }: UsersTableProps) {
  const router = useRouter();
  const [loading, startTransition] = useTransition();
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const { run, pending: exporting, error } = useAction();

  /** Every change goes back to page 1, unless the change is the page itself. */
  const update = (change: Partial<CustomerQuery>) =>
    startTransition(() => router.replace(`/users${customerQueryString({ ...query, page: 1, ...change })}`, { scroll: false }));

  const setTicked = (ids: string[], ticked: boolean) => {
    const next = new Set(selected);
    for (const id of ids) if (ticked) next.add(id); else next.delete(id);
    setSelected(next);
  };
  const exportRows = (ids: string[]) => run(() => exportCustomers(query, ids), downloadCsv);

  const pageIds = rows.map((row) => row.id);
  const allTicked = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
  const first = (query.page - 1) * pageSize + 1;

  return (
    <Card className="">
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-[18px] py-4">
        {selected.size > 0 ? (
          <>
            <span className="py-1.5 text-[13px] font-semibold" aria-live="polite">{selected.size} selected</span>
            <Button disabled={exporting} onClick={() => exportRows([...selected])}>Export selected</Button>
            <Button onClick={() => setSelected(new Set())}>Clear</Button>
          </>
        ) : (
          <>
            <UserSearch value={query.q} onSearch={(q) => update({ q })} />
            <UserFilter plan={query.plan} status={query.status} onChange={update} />
            {/* Phones have no column headers, so sorting gets its own control there. */}
            <select
              aria-label="Sort by" value={`${query.sort} ${query.dir}`} className={`${INPUT} w-auto! flex-1 py-2 sm:hidden`}
              onChange={(event) => { const [sort, dir] = event.target.value.split(" "); update({ sort: sort as SortKey, dir: dir as CustomerQuery["dir"] }); }}
            >
              {COLUMNS.map(({ key, label }) => (["asc", "desc"] as const).map((dir) => <option key={key + dir} value={`${key} ${dir}`}>{label} {dir === "asc" ? "↑" : "↓"}</option>))}
            </select>
            {canExport && (
              <Button variant="primary" className="ml-auto max-sm:w-full" disabled={exporting || total === 0} onClick={() => exportRows([])}>
                <Icon name="download" size={15} />{exporting ? "Exporting…" : "Export CSV"}
              </Button>
            )}
          </>
        )}
        <FormError>{error}</FormError>
      </div>

      {rows.length === 0 ? (
        <NoUsers onClear={() => update(DEFAULT_CUSTOMER_QUERY)} />
      ) : (
        <div aria-busy={loading} className={`transition-opacity ${loading ? "opacity-60" : ""}`}>
          <Table label="Users" minWidth={720}>
            <thead>
              <tr>
                {canExport && <Th className="w-11 pr-0! pl-[18px]!"><input type="checkbox" className="checkbox" aria-label="Select everyone on this page" checked={allTicked} onChange={() => setTicked(pageIds, !allTicked)} /></Th>}
                {COLUMNS.map(({ key, label }) => {
                  const active = query.sort === key;
                  return (
                    <Th key={key} aria-sort={active ? (query.dir === "asc" ? "ascending" : "descending") : undefined}>
                      <button type="button" onClick={() => update(nextSort(query, key))} className="inline-flex items-center gap-[5px] tracking-[inherit] uppercase hover:text-fg-2">
                        {label}
                        <Icon name="chevronUp" size={11} className={`transition ${active ? "text-fg" : "opacity-30"} ${active && query.dir === "desc" ? "rotate-180" : ""}`} />
                      </button>
                    </Th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                // The name is a real link for keyboards. Clicking anywhere else on the row is a mouse shortcut.
                <Tr key={row.id} onClick={() => router.push(`/users/${row.id}`)} className={`cursor-pointer ${selected.has(row.id) ? "bg-accent-soft" : ""}`}>
                  {canExport && (
                    <Td data-tick className="w-11 sm:pr-0! sm:pl-[18px]!" onClick={(event) => event.stopPropagation()}>
                      <input type="checkbox" className="checkbox" aria-label={`Select ${row.name}`} checked={selected.has(row.id)} onChange={(event) => setTicked([row.id], event.target.checked)} />
                    </Td>
                  )}
                  <Td><Link href={`/users/${row.id}`} onClick={(event) => event.stopPropagation()} className="flex items-center gap-[11px] font-medium"><Avatar name={row.name} />{row.name}</Link></Td>
                  <Td muted className="max-sm:basis-full">{row.email}</Td>
                  <Td><PlanBadge plan={row.plan} /></Td>
                  <Td muted label="Joined">{row.signedUp}</Td>
                  <Td><StatusDot status={row.status} /></Td>
                </Tr>
              ))}
            </tbody>
          </Table>
          <div className="flex flex-wrap items-center justify-between gap-3 px-[18px] py-[13px]">
            <p className="text-[12.5px] text-fg-3" aria-live="polite">Showing {formatInt(first)}–{formatInt(first + rows.length - 1)} of {formatInt(total)} users</p>
            <Pagination page={query.page} pages={pages} onPage={(page) => update({ page })} />
          </div>
        </div>
      )}
    </Card>
  );
}

function NoUsers({ onClear }: { onClear: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 px-5 py-16 text-center">
      <span className="flex size-[52px] items-center justify-center rounded-[14px] bg-card-2 text-fg-3"><Icon name="search" size={24} /></span>
      <div>
        <p className="text-[15px] font-semibold">No users found</p>
        <p className="mt-1 text-[13px] text-fg-3">Try adjusting your search or filters.</p>
      </div>
      <Button onClick={onClear}>Clear filters</Button>
    </div>
  );
}
