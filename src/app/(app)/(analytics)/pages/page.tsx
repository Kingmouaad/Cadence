import type { Metadata } from "next";
import { Sparkline } from "@/components/charts/sparkline";
import { Reveal } from "@/components/motion/reveal";
import { Card, CardBar, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { formatClock, formatInt } from "@/lib/format";
import { getPages } from "@/server/analytics";
import { pageRange, type SearchParams } from "@/server/page-range";

export const metadata: Metadata = { title: "Pages" };

const HIGH_BOUNCE = 55;

export default async function PagesPage({ searchParams }: { searchParams: SearchParams }) {
  const { scope, range } = await pageRange(searchParams);
  const pages = await getPages(scope, range);
  return (
    <>
      <PageHeader title="Pages" subtitle="Content performance across your site" />
      <Reveal>
        <Card className="">
          <CardBar><CardTitle title="All pages" /><span className="text-[12.5px] text-fg-3">{range.label}</span></CardBar>
          <Table label="All pages" minWidth={680}>
            <thead><tr><Th>Page</Th><Th>Trend</Th><Th>Views</Th><Th>Unique</Th><Th>Avg. time</Th><Th>Bounce</Th></tr></thead>
            <tbody>
              {pages.map((page) => (
                <Tr key={page.path}>
                  <Td><span className="font-medium">{page.path}</span></Td>
                  <Td label="Trend"><Sparkline values={page.trend} width={90} height={24} /></Td>
                  <Td label="Views">{formatInt(page.views)}</Td>
                  <Td muted label="Unique">{formatInt(page.visitors)}</Td>
                  <Td muted label="Avg. time">{formatClock(page.averageSec)}</Td>
                  <Td label="Bounce"><span className={page.bounce >= HIGH_BOUNCE ? "font-semibold text-down" : "text-fg-2"}>{page.bounce}%</span></Td>
                </Tr>
              ))}
              {pages.length === 0 && <tr><Td colSpan={6} muted className="py-10 text-center">No page views in this period.</Td></tr>}
            </tbody>
          </Table>
        </Card>
      </Reveal>
    </>
  );
}
