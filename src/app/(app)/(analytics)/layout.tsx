import type { ReactNode } from "react";
import { AddSampleData, SampleDataBanner } from "@/components/dashboard/sample-data";
import { can } from "@/lib/permissions";
import { hasAnalyticsData } from "@/server/analytics";
import { requireWorkspace } from "@/server/context";

/** Shared by the five data screens: an empty workspace gets one helpful message instead of five empty charts. */
export default async function AnalyticsLayout({ children }: { children: ReactNode }) {
  const { workspaceId, workspaceName, role, isSampleData } = await requireWorkspace();
  const canManage = can(role, "sampleData:manage");
  if (!(await hasAnalyticsData(workspaceId))) return <AddSampleData workspaceName={workspaceName} canManage={canManage} />;
  return (
    <>
      {isSampleData && <SampleDataBanner canManage={canManage} />}
      {children}
    </>
  );
}
