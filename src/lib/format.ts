import type { SlotTemplate } from "./types";

const WEEKDAY_LABELS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

export function parseIsoDate(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const date = parseIsoDate(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return toIsoDate(date);
}

/** ISO weekday: Monday = 1 ... Sunday = 7. */
export function isoWeekday(iso: string): number {
  const day = parseIsoDate(iso).getUTCDay();
  return day === 0 ? 7 : day;
}

export function eachDate(start: string, end: string): string[] {
  const dates: string[] = [];
  let cursor = start;
  let guard = 0;
  while (cursor <= end && guard < 400) {
    dates.push(cursor);
    cursor = addDays(cursor, 1);
    guard += 1;
  }
  return dates;
}

export function weekdayLabel(iso: string): string {
  return WEEKDAY_LABELS[isoWeekday(iso) - 1] ?? "";
}

export function shortDate(iso: string): string {
  const [, month, day] = iso.split("-");
  return `${Number(month)}月${Number(day)}日`;
}

export function weekRangeLabel(weekStart: string): string {
  const weekEnd = addDays(weekStart, 6);
  return `${weekStart.replaceAll("-", "/")} – ${weekEnd.replaceAll("-", "/")}`;
}

export function maskVisitorName(name: string): string {
  const chars = Array.from(name.trim());
  if (chars.length <= 1) return chars.length === 1 ? "*" : "";
  if (chars.length === 2) return `${chars[0]}*`;
  return `${chars[0]}${"*".repeat(chars.length - 2)}${chars[chars.length - 1]}`;
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return "*".repeat(Math.max(digits.length, 1));
  return `${digits.slice(0, 3)}${"*".repeat(digits.length - 7)}${digits.slice(-4)}`;
}

export function formatSlotLabel(template: Pick<SlotTemplate, "start" | "end">): string {
  return `${template.start}–${template.end}`;
}

export function bookingStatusLabel(status: string): string {
  switch (status) {
    case "confirmed":
      return "已确认";
    case "visited":
      return "已到访";
    case "no_show":
      return "未到";
    case "cancelled":
      return "已取消";
    default:
      return "未知";
  }
}
