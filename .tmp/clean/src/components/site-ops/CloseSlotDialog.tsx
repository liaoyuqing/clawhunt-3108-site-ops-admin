"use client";

import { useEffect, useState } from "react";
import { Button, Dialog, Textarea } from "tdesign-react";
import type { SiteOpsApi } from "@/lib/api/site-ops-mock";
import { weekdayLabel } from "@/lib/format";
import type { CloseSlotResult, VisitSlot } from "@/lib/types";

interface CloseSlotDialogProps {
  slot: VisitSlot | null;
  api: SiteOpsApi;
  onClose: () => void;
  onClosed: (result: CloseSlotResult) => void;
}

export function CloseSlotDialog({ slot, api, onClose, onClosed }: CloseSlotDialogProps) {
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (slot) {
      setReason("");
      setError("");
    }
  }, [slot]);

  const confirmed = slot?.confirmed ?? 0;
  const disabled = !slot || reason.trim().length === 0 || submitting;

  const handleConfirm = async () => {
    if (!slot || disabled) return;
    setSubmitting(true);
    try {
      const result = await api.closeSlot(slot.id, reason.trim());
      onClosed(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "关闭失败，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      visible={Boolean(slot)}
      header="关闭时段"
      width={520}
      onClose={onClose}
      destroyOnClose
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            取消
          </Button>
          <Button theme="danger" disabled={disabled} loading={submitting} onClick={() => void handleConfirm()}>
            确认关闭
          </Button>
        </div>
      }
    >
      {slot ? (
        <div className="space-y-3">
          <div className="rounded-lg bg-slate-50 px-3 py-2 text-[13px] text-ink-900">
            <p className="font-medium">
              {slot.date}（{weekdayLabel(slot.date)}） · {slot.label}
            </p>
            <p className="mt-0.5 text-[12px] text-slate-500">
              容量 {slot.capacity} 人 · 当前已确认 {confirmed} 个预约
            </p>
          </div>
          {confirmed > 0 ? (
            <p
              data-testid="close-warning"
              className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-800"
            >
              将取消 {confirmed} 个预约并短信通知访客。
            </p>
          ) : (
            <p
              data-testid="close-warning"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[12px] text-slate-600"
            >
              该时段暂无已确认预约，关闭后不会发送短信。
            </p>
          )}
          <div>
            <span className="field-label">关闭原因（必填）</span>
            <div data-testid="close-reason-field">
              <Textarea
                value={reason}
                onChange={(value) => setReason(String(value))}
                placeholder="例如：场地检修 / 节假日闭馆 / 临时占用"
                maxlength={120}
                autosize={{ minRows: 2, maxRows: 4 }}
              />
            </div>
          </div>
          {error ? (
            <p className="text-[12px] text-red-600" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
    </Dialog>
  );
}
