import { WorkbenchHeader } from "@/components/layout/WorkbenchHeader";
import { SiteOpsConsole } from "@/components/site-ops/SiteOpsConsole";

export default function SiteOpsPage() {
  return (
    <div className="min-h-screen">
      <WorkbenchHeader />
      <main className="mx-auto max-w-[1440px] px-6 py-5">
        <div className="mb-4">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">官网管理</p>
          <h1 className="text-[22px] font-semibold text-ink-900">参观与预约运营台</h1>
          <p className="mt-1 text-[12px] text-slate-500">
            排班、名单与线索池同步集中在一个工作台；所有访客信息在界面上以打码形式展示。
          </p>
        </div>
        <SiteOpsConsole />
      </main>
    </div>
  );
}
