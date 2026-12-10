"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Checkbox, Table, Tag } from "tdesign-react";
import { siteOpsApi, type SiteOpsApi } from "@/lib/api/site-ops-mock";
import type { RetryResult, SyncException } from "@/lib/types";

interface SyncExceptionsTabProps {
  api?: SiteOpsApi;
}

export function SyncExceptionsTab({ api = siteOpsApi }: SyncExceptionsTabProps) {
  const [rows, setRows] = useState<SyncException[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const next = await api.listSyncExceptions();
      setRows(next);
      setSelected((current) => current.filter((id) => next.some((row) => row.id === id)));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "同步异常加载失败");
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const toggle = (id: string, checked: boolean) => {
    setSelected((current) => (checked ? [...current, id] : current.filter((item) => item !== id)));
  };

  const allSelected = rows.length > 0 && selected.length === rows.length;

  const toggleAll = (checked: boolean) => {
    setSelected(checked ? rows.map((row) => row.id) : []);
  };

  const handleRetry = async (id: string) => {
    setBusy(true);
    try {
      const result = await api.retrySyncException(id);
      setMessage(`${id}：${result.message}`);
      await reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "重试失败，请稍后重试");
    } finally {
      setBusy(false);
    }
  };

  const handleBatchRetry = async () => {
    if (selected.length === 0) return;
    setBusy(true);
    try {
      const results: RetryResult[] = [];
      for (const id of selected) {
        results.push(await api.retrySyncException(id));
      }
      const ok = results.filter((item) => item.ok).length;
      setMessage(`批量重试完成：提交 ${results.length} 条，成功 ${ok} 条，失败 ${results.length - ok} 条`);
      setSelected([]);
      await reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "批量重试失败，请稍后重试");
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    {
      colKey: "selection",
      title: "",
      width: 44,
      cell: ({ row }: { row: SyncException }) => (
        <div data-testid={`select-sync-${row.id}`}>
          <Checkbox
            checked={selected.includes(row.id)}
            onChange={(checked) => toggle(row.id, Boolean(checked))}
          />
        </div>
      ),
    },
    { colKey: "id", title: "编号", width: 164 },
    { colKey: "source", title: "来源", width: 124 },
    {
      colKey: "lastError",
      title: "最后错误",
      width: 264,
      cell: ({ row }: { row: SyncException }) => (
        <span className="text-[12px] text-red-700" title={row.lastError}>
          {row.lastError}
        </span>
      ),
    },
    {
      colKey: "retryCount",
      title: "重试次数",
      width: 92,
      align: "right" as const,
      cell: ({ row }: { row: SyncException }) => (
        <span data-testid={`retry-count-${row.id}`}>{row.retryCount}</span>
      ),
    },
    {
      colKey: "lastAttemptAt",
      title: "最后尝试时间",
      width: 152,
      cell: ({ row }: { row: SyncException }) => <span className="text-[12px]">{row.lastAttemptAt}</span>,
    },
    {
      colKey: "actions",
      title: "操作",
      width: 92,
      cell: ({ row }: { row: SyncException }) => (
        <div data-testid={`retry-${row.id}`}>
          <Button size="small" variant="text" theme="primary" disabled={busy} onClick={() => void handleRetry(row.id)}>
            重试
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div data-testid="sync-exceptions-tab">
      <div className="toolbar justify-between pb-3">
        <div>
          <h2 className="text-[15px] font-semibold text-ink-900">同步异常</h2>
          <p className="mt-1 text-[12px] text-slate-500">
            写入招商线索池失败的数据会在此排队；重试成功后会从队列中消除。
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div data-testid="select-all-sync">
            <Checkbox checked={allSelected} indeterminate={selected.length > 0 && !allSelected} onChange={(checked) => toggleAll(Boolean(checked))}>
              全选
            </Checkbox>
          </div>
          <div data-testid="batch-retry">
            <Button theme="primary" size="small" disabled={selected.length === 0 || busy} onClick={() => void handleBatchRetry()}>
              批量重试{selected.length > 0 ? `（${selected.length}）` : ""}
            </Button>
          </div>
        </div>
      </div>

      <div className="mb-3 flex items-center gap-2 text-[12px] text-slate-600">
        <Tag variant="light" theme="warning">
          待处理 {rows.length} 条
        </Tag>
        <span data-testid="selected-count">已勾选 {selected.length} 条</span>
      </div>

      {message ? (
        <p
          className="mb-2 rounded-lg bg-emerald-50 px-3 py-1.5 text-[12px] text-emerald-700"
          data-testid="sync-result-message"
        >
          {message}
        </p>
      ) : null}
      {error ? (
        <p className="mb-2 rounded-lg bg-red-50 px-3 py-1.5 text-[12px] text-red-700" data-testid="sync-error">
          {error}
        </p>
      ) : null}

      <div data-testid="sync-table">
        <Table<SyncException>
          rowKey="id"
          data={rows}
          columns={columns}
          loading={loading}
          size="small"
          stripe
          hover
          empty="暂无同步异常"
        />
      </div>
    </div>
  );
}
