"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Tag } from "tdesign-react";
import { siteOpsApi, type SiteOpsApi } from "@/lib/api/site-ops-mock";
import { addDays, eachDate, shortDate, weekdayLabel, weekRangeLabel } from "@/lib/format";
import { weekStartOf } from "@/lib/mock/site-ops-seed";
import type { VisitSlot } from "@/lib/types";
import { BatchGenerateDialog } from "./BatchGenerateDialog";
import { CloseSlotDialog } from "./CloseSlotDialog";

/** Demo week: 2026-12-14 is a Monday and hosts the two confirmed visits used by AC1. */
export const DEFAULT_WEEK_START = "2026-12-14";

interface ScheduleWeekViewProps {
  api?: SiteOpsApi;
}

export function ScheduleWeekView({ api = siteOpsApi }: ScheduleWeekViewProps) {
  const [weekStart, setWeekStart] = useState(DEFAULT_WEEK_START);
  const [slots, setSlots] = useState<VisitSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [closeTarget, setCloseTarget] = useState<VisitSlot | null>(null);
  const [batchOpen, setBatchOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const next = await api.listSlots(weekStart);
      setSlots(next);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "排班加载失败");
    } finally {
      setLoading(false);
    }
  }, [api, weekStart]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const days = useMemo(() => eachDate(weekStart, addDays(weekStart, 6)), [weekStart]);
  const stats = useMemo(() => {
    const open = slots.filter((slot) => slot.status === "open").length;
    const closed = slots.filter((slot) => slot.status === "closed").length;
    const confirmed = slots.reduce((total, slot) => total + slot.confirmed, 0);
    return { open, closed, confirmed };
  }, [slots]);

  const slotsOf = (date: string) => slots.filter((slot) => slot.date === date);

  const handleReopen = async (slot: VisitSlot) => {
    await api.reopenSlot(slot.id);
    setNotice(`已重新开放 ${slot.date} ${slot.label}`);
    await reload();
  };

  return (
    <div data-testid="schedule-week-view">
      <div className="toolbar justify-between pb-3">
        <div>
          <h2 className="text-[15px] font-semibold text-ink-900">参观排班 · 周视图</h2>
          <p className="mt-1 text-[12px] text-slate-500">
            每个时段的余量按「容量 − 已确认预约」实时计算；关闭时段必须填写原因。
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div data-testid="week-prev">
            <Button
              size="small"
              variant="outline"
              onClick={() => setWeekStart(addDays(weekStart, -7))}
            >
              上一周
            </Button>
          </div>
          <span className="min-w-[176px] text-center text-[12px] font-medium text-ink-800" data-testid="week-label">
            {weekRangeLabel(weekStart)}
          </span>
          <div data-testid="week-next">
            <Button size="small" variant="outline" onClick={() => setWeekStart(addDays(weekStart, 7))}>
              下一周
            </Button>
          </div>
          <div data-testid="open-batch-dialog">
            <Button theme="primary" size="small" onClick={() => setBatchOpen(true)}>
              批量生成时段
            </Button>
          </div>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2 text-[12px] text-slate-600">
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">开放 {stats.open} 个时段</span>
        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-brand-700">已确认预约 {stats.confirmed} 个</span>
        {stats.closed > 0 ? (
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">已关闭 {stats.closed} 个</span>
        ) : null}
        {notice ? (
          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-700" data-testid="schedule-notice">
            {notice}
          </span>
        ) : null}
        {error ? (
          <span className="rounded-full bg-red-50 px-2.5 py-1 text-red-700" data-testid="schedule-error">
            {error}
          </span>
        ) : null}
      </div>

      {loading && slots.length === 0 ? (
        <p className="py-16 text-center text-[13px] text-slate-500">加载排班中…</p>
      ) : (
        <div className="grid grid-cols-7 gap-2" data-testid="week-grid">
          {days.map((date) => (
            <div
              key={date}
              className="rounded-lg border border-slate-200 bg-slate-50/70 p-1.5"
              data-testid={`day-column-${date}`}
            >
              <div className="mb-2 border-b border-slate-200 pb-1.5">
                <p className="text-[12px] font-semibold text-ink-900">{weekdayLabel(date)}</p>
                <p className="text-[11px] text-slate-500">{shortDate(date)}</p>
              </div>
              <div className="space-y-1.5">
                {slotsOf(date).map((slot) => (
                  <article
                    key={slot.id}
                    data-testid={`slot-${slot.id}`}
                    className={`rounded-lg border p-1.5 ${
                      slot.status === "closed" ? "border-slate-200 bg-slate-100" : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[12px] font-medium text-ink-900">{slot.label}</span>
                      <div data-testid={`slot-status-${slot.id}`}>
                        <Tag size="small" variant="light" theme={slot.status === "closed" ? "default" : "success"}>
                          {slot.status === "closed" ? "已关闭" : "开放"}
                        </Tag>
                      </div>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      余量{" "}
                      <span
                        className={`font-semibold ${slot.capacity - slot.confirmed <= 1 ? "text-amber-600" : "text-ink-900"}`}
                      >
                        {slot.capacity - slot.confirmed}
                      </span>
                      /{slot.capacity}
                    </p>
                    {slot.confirmed > 0 && slot.status === "open" ? (
                      <p className="text-[11px] text-brand-700" data-testid={`slot-confirmed-${slot.id}`}>
                        已确认 {slot.confirmed} 个预约
                      </p>
                    ) : null}
                    {slot.status === "closed" ? (
                      <p className="mt-1 text-[11px] text-slate-500" data-testid={`slot-reason-${slot.id}`}>
                        原因：{slot.closeReason}
                      </p>
                    ) : null}
                    <div className="mt-1" data-testid={`slot-action-${slot.id}`}>
                      {slot.status === "open" ? (
                        <Button size="small" variant="text" theme="danger" onClick={() => setCloseTarget(slot)}>
                          关闭时段
                        </Button>
                      ) : (
                        <Button size="small" variant="text" onClick={() => void handleReopen(slot)}>
                          重新开放
                        </Button>
                      )}
                    </div>
                  </article>
                ))}
                {slotsOf(date).length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-200 px-2 py-3 text-center text-[11px] text-slate-400">
                    未排班
                  </p>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}

      <CloseSlotDialog
        slot={closeTarget}
        api={api}
        onClose={() => setCloseTarget(null)}
        onClosed={(result) => {
          setCloseTarget(null);
          setNotice(
            `已关闭 ${result.slot.date} ${result.slot.label}，取消 ${result.cancelledBookings} 个预约并已发送短信通知`,
          );
          void reload();
        }}
      />

      <BatchGenerateDialog
        visible={batchOpen}
        api={api}
        onClose={() => setBatchOpen(false)}
        onGenerated={(result, input) => {
          setBatchOpen(false);
          setNotice(`已生成 ${result.created} 个时段，跳过 ${result.skipped} 个已存在时段`);
          const firstDate = result.dates[0] ?? input.startDate;
          setWeekStart(weekStartOf(firstDate));
          void reload();
        }}
      />
    </div>
  );
}
