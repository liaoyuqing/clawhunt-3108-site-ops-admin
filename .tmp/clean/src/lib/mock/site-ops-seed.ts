import { addDays, eachDate, formatSlotLabel, isoWeekday } from "@/lib/format";
import type { Booking, SlotPeriod, SlotTemplate, SyncException, VisitSlot } from "@/lib/types";

/** Demo clock: every mock record is anchored to this date so screenshots and tests stay stable. */
export const MOCK_TODAY = "2026-12-14";
export const MOCK_NOW_LABEL = "2026-12-10 20:30";

export const SLOT_TEMPLATES: SlotTemplate[] = [
  { start: "09:30", end: "11:00", capacity: 8 },
  { start: "14:00", end: "15:30", capacity: 6 },
  { start: "16:00", end: "17:30", capacity: 4 },
];

export const HOLIDAY_OPTIONS = [
  { label: "2026-12-24 平安夜", value: "2026-12-24" },
  { label: "2026-12-25 圣诞节", value: "2026-12-25" },
  { label: "2027-01-01 元旦", value: "2027-01-01" },
];

function periodOf(start: string): SlotPeriod {
  if (start < "12:00") return "morning";
  if (start < "17:00") return "afternoon";
  return "evening";
}

export function slotId(date: string, template: SlotTemplate): string {
  return `${date}-${template.start.replace(":", "")}-${template.end.replace(":", "")}`;
}

/** Four working weeks of demo schedule, Monday to Saturday. */
export function createSeedSlots(): VisitSlot[] {
  const slots: VisitSlot[] = [];
  const dates = eachDate("2026-12-07", "2026-12-31");
  for (const date of dates) {
    const weekday = isoWeekday(date);
    if (weekday === 7) continue;
    for (const template of SLOT_TEMPLATES) {
      const closed = date === "2026-12-16" && template.start === "16:00";
      slots.push({
        id: slotId(date, template),
        date,
        period: periodOf(template.start),
        label: formatSlotLabel(template),
        capacity: template.capacity,
        confirmed: 0,
        status: closed ? "closed" : "open",
        closeReason: closed ? "场地例行检修，暂停开放" : undefined,
      });
    }
  }
  return slots;
}

function booking(
  bookingNo: string,
  slotDate: string,
  template: SlotTemplate,
  visitorName: string,
  visitorPhone: string,
  company: string,
  headcount: number,
  purpose: string,
  status: Booking["status"],
  source: string,
): Booking {
  return {
    bookingNo,
    slotId: slotId(slotDate, template),
    date: slotDate,
    visitTime: `${template.start}–${template.end}`,
    visitorName,
    visitorPhone,
    company,
    headcount,
    purpose,
    status,
    source,
  };
}

const [MORNING, AFTERNOON, EVENING] = SLOT_TEMPLATES as [SlotTemplate, SlotTemplate, SlotTemplate];

export function createSeedBookings(): Booking[] {
  return [
    booking("BK-20261214-001", "2026-12-14", MORNING, "张伟明", "13800000001", "澄明医疗器械有限公司", 3, "场地参观", "confirmed", "官网预约"),
    booking("BK-20261214-002", "2026-12-14", MORNING, "李娜", "13800000002", "澜桥智能装备有限公司", 2, "场地参观", "confirmed", "小程序会员端"),
    booking("BK-20261214-003", "2026-12-14", AFTERNOON, "王建国", "13800000003", "长风新材料科技有限公司", 5, "会议场地", "visited", "官网预约"),
    booking("BK-20261214-004", "2026-12-14", EVENING, "赵敏", "13800000004", "云栖数字科技有限公司", 1, "会员入会咨询", "no_show", "电话登记"),
    booking("BK-20261215-001", "2026-12-15", MORNING, "陈志强", "13800000005", "恒睿工业设计有限公司", 4, "场地参观", "confirmed", "官网预约"),
    booking("BK-20261216-001", "2026-12-16", AFTERNOON, "周静", "13800000006", "合川品牌咨询有限公司", 2, "会员入会咨询", "confirmed", "小程序会员端"),
    booking("BK-20261217-001", "2026-12-17", MORNING, "吴海涛", "13800000007", "蓝湾供应链管理有限公司", 6, "会议场地", "confirmed", "招商工作台"),
    booking("BK-20261218-001", "2026-12-18", AFTERNOON, "孙丽", "13800000008", "棠棣文化传播有限公司", 3, "场地参观", "cancelled", "官网预约"),
    booking("BK-20261221-001", "2026-12-21", MORNING, "郑凯", "13800000009", "启元机器人有限公司", 2, "场地参观", "confirmed", "官网预约"),
  ];
}

export function createSeedSyncExceptions(): SyncException[] {
  return [
    { id: "SYNC-20261210-091", source: "官网预约表单", lastError: "线索池写入超时（lead-pool 504）", retryCount: 2, lastAttemptAt: "2026-12-10 18:42", payloadDigest: "sha256:6f1c…a902" },
    { id: "SYNC-20261210-092", source: "小程序会员端", lastError: "org_id 校验失败：目标组织不可写", retryCount: 3, lastAttemptAt: "2026-12-10 19:05", payloadDigest: "sha256:41ab…7d10" },
    { id: "SYNC-20261210-093", source: "招商工作台", lastError: "字段映射缺失：enterprise_scale", retryCount: 1, lastAttemptAt: "2026-12-10 19:22", payloadDigest: "sha256:9c02…3fe4" },
    { id: "SYNC-20261210-094", source: "官网入会申请", lastError: "线索池限流（429），窗口未释放", retryCount: 4, lastAttemptAt: "2026-12-10 20:01", payloadDigest: "sha256:2d77…b118" },
    { id: "SYNC-20261210-095", source: "线下活动签到", lastError: "网络抖动：连接被重置", retryCount: 0, lastAttemptAt: "2026-12-10 20:18", payloadDigest: "sha256:be31…5c0a" },
  ];
}

export function weekStartOf(iso: string): string {
  return addDays(iso, 1 - isoWeekday(iso));
}
