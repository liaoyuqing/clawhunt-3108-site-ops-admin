export function WorkbenchHeader() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between px-6">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-[13px] font-semibold text-white">
            空
          </span>
          <div className="leading-tight">
            <p className="text-[13px] font-semibold text-ink-900">会员空间平台 · 员工工作台</p>
            <p className="text-[11px] text-slate-500">官网运营 / 参观与预约</p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-[12px] text-slate-500">
          <span className="rounded-full bg-slate-100 px-2.5 py-1">数据源：本地 mock</span>
          <span>运营管理员 · 演示账号</span>
        </div>
      </div>
    </header>
  );
}
