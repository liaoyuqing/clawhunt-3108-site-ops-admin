"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, Checkbox, DatePicker, Dialog, Input, Select } from "tdesign-react";
import type { SiteOpsApi } from "@/lib/api/site-ops-mock";
import { eachDate, isoWeekday, toIsoDate } from "@/lib/format";
import { HOLIDAY_OPTIONS, SLOT_TEMPLATES } from "@/lib/mock/site-ops-seed";
import type { GenerateSlotsInput, GenerateSlotsResult, SlotTemplate } from "@/lib/types";

const WEEKDAY_OPTIONS = [
  { label: "周一", value: 1 },
  { label: "周二", value: 2 },
  { label: "周三", value: 3 },
  { label: "周四", value: 4 },
  { label: "周五", value: 5 },
  { label: "周六", value: 6 },
  { label: "周日", value: 7 },
];

function normalizeDate(value: unknown, fallback: string): string {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  if (value instanceof Date) return toIsoDate(value);
  return fallback;
}

interface BatchGenerateDialogProps {
  visible: boolean;
  api: SiteOpsApi;
  onClose: () => void;
  onGenerated: (result: GenerateSlotsResult, input: GenerateSlotsInput) => void;
}

export function BatchGenerateDialog({ visible, api, onClose, onGenerated }: BatchGenerateDialogProps) {
  const [startDate, setStartDate] = useState("2026-12-21");
  const [endDate, setEndDate] = useState("2026-12-31");
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [templates, setTemplates] = useState<SlotTemplate[]>([
    SLOT_TEMPLATES[0] ?? { start: "09:30", end: "11:00", capacity: 8 },
  ]);
  const [holidays, setHolidays] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (visible) {
      setError("");
    }
  }, [visible]);

  const invalidTemplate = templates.some(
    (template) => !template.start || !template.end || template.start >= template.end || template.capacity < 1,
  );
  const invalidRange = startDate > endDate || weekdays.length === 0 || templates.length === 0;

  const previewCount = useMemo(() => {
    if (invalidRange) return 0;
    const dates = eachDate(startDate, endDate).filter(
      (date) => weekdays.includes(isoWeekday(date)) && !holidays.includes(date),
    );
    return dates.length * templates.length;
  }, [startDate, endDate, weekdays, holidays, templates, invalidRange]);

  const updateTemplate = (index: number, patch: Partial<SlotTemplate>) => {
    setTemplates((current) =>
      current.map((template, position) => (position === index ? { ...template, ...patch } : template)),
    );
  };

  const addTemplate = () => {
    setTemplates((current) => [...current, { start: "19:00", end: "20:30", capacity: 4 }]);
  };

  const removeTemplate = (index: number) => {
    setTemplates((current) => current.filter((_, position) => position !== index));
  };

  const handleConfirm = async () => {
    if (invalidTemplate || invalidRange) {
      setError("请补齐日期范围、星期与时段模板（开始时间必须早于结束时间）");
      return;
    }
    const input: GenerateSlotsInput = { startDate, endDate, weekdays, templates, holidays };
    setSubmitting(true);
    try {
      const result = await api.generateSlots(input);
      onGenerated(result, input);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "生成失败，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      visible={visible}
      header="批量生成参观时段"
      width={680}
      onClose={onClose}
      destroyOnClose
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            取消
          </Button>
          <Button
            theme="primary"
            disabled={invalidTemplate || invalidRange}
            loading={submitting}
            onClick={() => void handleConfirm()}
          >
            生成时段
          </Button>
        </div>
      }
    >
      <div className="space-y-4" data-testid="batch-generate-form">
        <div>
          <span className="field-label">日期范围</span>
          <div className="flex items-center gap-2" data-testid="date-range">
            <div className="flex-1" data-testid="start-date-picker">
              <DatePicker
                value={startDate}
                format="YYYY-MM-DD"
                placeholder="开始日期"
                onChange={(value) => setStartDate(normalizeDate(value, startDate))}
              />
            </div>
            <span className="text-slate-400">至</span>
            <div className="flex-1" data-testid="end-date-picker">
              <DatePicker
                value={endDate}
                format="YYYY-MM-DD"
                placeholder="结束日期"
                onChange={(value) => setEndDate(normalizeDate(value, endDate))}
              />
            </div>
          </div>
        </div>

        <div>
          <span className="field-label">生效星期（多选）</span>
          <div data-testid="weekday-group">
            <Checkbox.Group
              value={weekdays}
              options={WEEKDAY_OPTIONS}
              onChange={(value) => setWeekdays(value.map(Number))}
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[12px] font-medium text-slate-600">时段模板</span>
            <div data-testid="add-template">
              <Button size="small" variant="outline" onClick={addTemplate}>
                新增时段
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            {templates.map((template, index) => (
              <div
                key={`template-${index}`}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5"
                data-testid={`slot-template-${index}`}
              >
                <div className="w-[104px]">
                  <Input
                    value={template.start}
                    placeholder="09:30"
                    onChange={(value) => updateTemplate(index, { start: String(value) })}
                  />
                </div>
                <span className="text-slate-400">–</span>
                <div className="w-[104px]">
                  <Input
                    value={template.end}
                    placeholder="11:00"
                    onChange={(value) => updateTemplate(index, { end: String(value) })}
                  />
                </div>
                <div className="w-[92px]">
                  <Input
                    value={String(template.capacity)}
                    placeholder="容量"
                    onChange={(value) => updateTemplate(index, { capacity: Number(value) || 0 })}
                  />
                </div>
                <span className="text-[11px] text-slate-500">人/时段</span>
                <div className="ml-auto" data-testid={`remove-template-${index}`}>
                  <Button
                    size="small"
                    variant="text"
                    theme="danger"
                    disabled={templates.length === 1}
                    onClick={() => removeTemplate(index)}
                  >
                    删除时段 {index + 1}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <span className="field-label">节假日（多选，命中的日期跳过生成）</span>
          <div data-testid="holiday-select">
            <Select
              multiple
              clearable
              value={holidays}
              options={HOLIDAY_OPTIONS}
              placeholder="选择需要跳过的节假日"
              onChange={(value) => setHolidays(value as string[])}
            />
          </div>
        </div>

        <div className="rounded-lg bg-brand-50 px-3 py-2 text-[12px] text-brand-700" data-testid="generate-preview">
          预计生成 {previewCount} 个时段：{weekdays.length} 个星期 × {templates.length} 个模板
          {holidays.length > 0 ? `，跳过 ${holidays.length} 个节假日` : ""}
        </div>

        {error ? (
          <p className="text-[12px] text-red-600" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
