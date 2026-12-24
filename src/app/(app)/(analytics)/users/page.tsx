import type { Metadata } from "next";
import { Reveal } from "@/components/motion/reveal";
import { PageHeader } from "@/components/ui/page-header";
import { customerQuerySchema } from "@/lib/customer-query";
import { dayIn, longDay } from "@/lib/date-range";
import { can } from "@/lib/permissions";
import { requireWorkspace } from "@/server/context";
import { listCustomers, PAGE_SIZE } from "@/server/customers";
import type { SearchParams } from "@/server/page-range";
import { UsersTable } from "./users-table";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage({ searchParams }: { searchParams: SearchParams }) {
  const [{ workspaceId, timezone, role }, params] = await Promise.all([requireWorkspace(), searchParams]);
  const query = customerQuerySchema.parse(params);
  const { rows, total, page, pages } = await listCustomers(workspaceId, query);
  return (
    <>
      <PageHeader title="Users" subtitle="Manage and inspect your user base" />
      <Reveal>
        <UsersTable
          rows={rows.map(({ signedUpAt, ...row }) => ({ ...row, signedUp: longDay(dayIn(timezone, signedUpAt)) }))}
          query={{ ...query, page }}
          total={total}
          pages={pages}
          pageSize={PAGE_SIZE}
          canExport={can(role, "customers:export")}
        />
      </Reveal>
    </>
  );
}
