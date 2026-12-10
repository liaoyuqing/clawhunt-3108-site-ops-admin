"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, DatePicker, Dialog, Radio, Table, Tag } from "tdesign-react";
import { siteOpsApi, type SiteOpsApi } from "@/lib/api/site-ops-mock";
import { bookingStatusLabel, maskPhone, maskVisitorName } from "@/lib/format";
import { MOCK_TODAY } from "@/lib/mock/site-ops-seed";
import type { Booking, BookingStatus } from "@/lib/types";

type StatusFilter = BookingStatus | "all";

const STATUS_OPTIONS: Array<{ label: string; value: StatusFilter }> = [
  { label: "全部状态", value: "all" },
  { label: "已确认", value: "confirmed" },
  { label: "已到访", value: "visited" },
  { label: "未到", value: "no_show" },
  { label: "已取消", value: "cancelled" },
];

const STATUS_THEME: Record<BookingStatus, "primary" | "success" | "warning" | "danger"> = {
  confirmed: "primary",
  visited: "success",
  no_show: "warning",
  cancelled: "danger",
};

function normalizeDate(value: unknown, fallback: string): string {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return fallback;
}

interface BookingListTabProps {
  api?: SiteOpsApi;
}

export function BookingListTab({ api = siteOpsApi }: BookingListTabProps) {
  const [date, setDate] = useState(MOCK_TODAY);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [rows, setRows] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [exportOpen, setExportOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const next = await api.listBookings({ date, status });
      setRows(next);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "预约名单加载失败");
    } finally {
      setLoading(false);
    }
  }, [api, date, status]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleMark = async (bookingNo: string, next: "visited" | "no_show") => {
    try {
      await api.markBooking(bookingNo, next);
      setMessage(`${bookingNo} 已标记为${bookingStatusLabel(next)}`);
      await reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "标记失败，请稍后重试");
    }
  };

  const handleExport = async () => {
    try {
      const result = await api.exportDailyBookings(date);
      setExportOpen(false);
      setMessage(`已导出 ${result.count} 条预约（${result.fileName}），姓名与手机号保持打码`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "导出失败，请稍后重试");
    }
  };

  const columns = [
    { colKey: "bookingNo", title: "预约编号", width: 158 },
    {
      colKey: "visitTime",
      title: "到访时间",
      width: 156,
      cell: ({ row }: { row: Booking }) => (
        <span className="text-[12px] text-ink-900">
          {row.date} {row.visitTime}
        </span>
      ),
    },
    {
      colKey: "visitorName",
      title: "访客（打码）",
      width: 128,
      cell: ({ row }: { row: Booking }) => (
        <div data-testid={`visitor-${row.bookingNo}`}>
          <p className="text-[12px] font-medium text-ink-900">{maskVisitorName(row.visitorName)}</p>
          <p className="text-[11px] text-slate-500">{maskPhone(row.visitorPhone)}</p>
        </div>
      ),
    },
    { colKey: "company", title: "公司", width: 196, ellipsis: true },
    { colKey: "headcount", title: "人数", width: 68, align: "right" as const },
    { colKey: "purpose", title: "目的", width: 118 },
    {
      colKey: "status",
      title: "状态",
      width: 88,
      cell: ({ row }: { row: Booking }) => (
        <span data-testid={`status-${row.bookingNo}`}>
          <Tag size="small" variant="light" theme={STATUS_THEME[row.status]}>
            {bookingStatusLabel(row.status)}
          </Tag>
        </span>
      ),
    },
    { colKey: "source", title: "来源", width: 104 },
    {
      colKey: "actions",
      title: "操作",
      width: 152,
      cell: ({ row }: { row: Booking }) =>
        row.status === "confirmed" ? (
          <div className="flex gap-1" data-testid={`booking-actions-${row.bookingNo}`}>
            <Button size="small" variant="text" theme="primary" onClick={() => void handleMark(row.bookingNo, "visited")}>
              标记到访
            </Button>
            <Button size="small" variant="text" theme="warning" onClick={() => void handleMark(row.bookingNo, "no_show")}>
              标记未到
            </Button>
          </div>
        ) : (
          <span className="text-[11px] text-slate-400">—</span>
        ),
    },
  ];

  return (
    <div data-testid="booking-list-tab">
      <div className="toolbar justify-between pb-3">
        <div>
          <h2 className="text-[15px] font-semibold text-ink-900">预约名单</h2>
          <p className="mt-1 text-[12px] text-slate-500">
            访客姓名与手机号在列表与导出文件中均按打码规则展示；行内可直接标记到访状态。
          </p>
        </div>
        <div data-testid="open-export-dialog">
          <Button size="small" variant="outline" onClick={() => setExportOpen(true)}>
            导出当日名单
          </Button>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="text-[12px] text-slate-600">到访日期</span>
          <div data-testid="booking-date-filter" className="w-[150px]">
            <DatePicker
              value={date}
              format="YYYY-MM-DD"
              onChange={(value) => setDate(normalizeDate(value, date))}
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[12px] text-slate-600">状态</span>
          <div data-testid="booking-status-filter">
            <Radio.Group
              value={status}
              options={STATUS_OPTIONS}
              onChange={(value) => setStatus(value as StatusFilter)}
            />
          </div>
        </div>
        <span className="ml-auto text-[12px] text-slate-500" data-testid="booking-count">
          共 {rows.length} 条
        </span>
      </div>

      {message ? (
        <p
          className="mb-2 rounded-lg bg-emerald-50 px-3 py-1.5 text-[12px] text-emerald-700"
          data-testid="booking-notice"
        >
          {message}
        </p>
      ) : null}
      {error ? (
        <p className="mb-2 rounded-lg bg-red-50 px-3 py-1.5 text-[12px] text-red-700" data-testid="booking-error">
          {error}
        </p>
      ) : null}

      <div data-testid="booking-table">
        <Table<Booking>
          rowKey="bookingNo"
          data={rows}
          columns={columns}
          loading={loading}
          size="small"
          stripe
          hover
          empty="当日暂无预约"
        />
      </div>

      <Dialog
        visible={exportOpen}
        header="导出当日名单"
        width={480}
        onClose={() => setExportOpen(false)}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setExportOpen(false)}>
              取消
            </Button>
            <Button theme="primary" onClick={() => void handleExport()}>
              确认导出
            </Button>
          </div>
        }
      >
        <p className="text-[13px] text-ink-900">
          将导出 {date} 的 {rows.length} 条预约记录为 CSV 文件，文件中的访客姓名与手机号继续保持打码，导出后不可撤回。
        </p>
        <p className="mt-2 text-[12px] text-slate-500">请确认日期与条数无误后再继续。</p>
      </Dialog>
    </div>
  );
}
