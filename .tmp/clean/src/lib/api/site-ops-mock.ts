import { addDays, eachDate, formatSlotLabel, isoWeekday } from "@/lib/format";
import {
  createSeedBookings,
  createSeedSlots,
  createSeedSyncExceptions,
  MOCK_NOW_LABEL,
  slotId,
} from "@/lib/mock/site-ops-seed";
import type {
  Booking,
  BookingFilter,
  BookingStatus,
  CloseSlotResult,
  ExportResult,
  GenerateSlotsInput,
  GenerateSlotsResult,
  RetryResult,
  SlotPeriod,
  SyncException,
  VisitSlot,
} from "@/lib/types";

export interface SiteOpsApi {
  listSlots(weekStart: string): Promise<VisitSlot[]>;
  closeSlot(slotId: string, reason: string): Promise<CloseSlotResult>;
  reopenSlot(slotId: string): Promise<VisitSlot>;
  generateSlots(input: GenerateSlotsInput): Promise<GenerateSlotsResult>;
  listBookings(filter: BookingFilter): Promise<Booking[]>;
  markBooking(bookingNo: string, status: Extract<BookingStatus, "visited" | "no_show">): Promise<Booking>;
  exportDailyBookings(date: string): Promise<ExportResult>;
  listSyncExceptions(): Promise<SyncException[]>;
  retrySyncException(id: string): Promise<RetryResult>;
}

const PERIOD_ORDER: Record<SlotPeriod, number> = { morning: 0, afternoon: 1, evening: 2 };

interface MockApiSeed {
  slots?: VisitSlot[];
  bookings?: Booking[];
  exceptions?: SyncException[];
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function createMockApi(seed: MockApiSeed = {}): SiteOpsApi {
  const slots: VisitSlot[] = clone(seed.slots ?? createSeedSlots());
  const bookings: Booking[] = clone(seed.bookings ?? createSeedBookings());
  const exceptions: SyncException[] = clone(seed.exceptions ?? createSeedSyncExceptions());

  const confirmedOf = (id: string) =>
    bookings.filter((item) => item.slotId === id && item.status === "confirmed").length;

  const withCount = (slot: VisitSlot): VisitSlot => ({ ...slot, confirmed: confirmedOf(slot.id) });

  return {
    async listSlots(weekStart) {
      const days = eachDate(weekStart, addDays(weekStart, 6));
      return slots
        .filter((slot) => days.includes(slot.date))
        .map(withCount)
        .sort((a, b) =>
          a.date === b.date
            ? PERIOD_ORDER[a.period] - PERIOD_ORDER[b.period]
            : a.date.localeCompare(b.date),
        );
    },

    async closeSlot(id, reason) {
      const slot = slots.find((item) => item.id === id);
      if (!slot) throw new Error(`未找到时段 ${id}`);
      const cancelledBookings = confirmedOf(id);
      slot.status = "closed";
      slot.closeReason = reason.trim();
      for (const booking of bookings) {
        if (booking.slotId === id && booking.status === "confirmed") booking.status = "cancelled";
      }
      return { slot: withCount(slot), cancelledBookings };
    },

    async reopenSlot(id) {
      const slot = slots.find((item) => item.id === id);
      if (!slot) throw new Error(`未找到时段 ${id}`);
      slot.status = "open";
      slot.closeReason = undefined;
      return withCount(slot);
    },

    async generateSlots(input) {
      const result: GenerateSlotsResult = { created: 0, skipped: 0, dates: [] };
      for (const date of eachDate(input.startDate, input.endDate)) {
        if (!input.weekdays.includes(isoWeekday(date))) continue;
        if (input.holidays.includes(date)) continue;
        for (const template of input.templates) {
          const id = slotId(date, template);
          if (slots.some((item) => item.id === id)) {
            result.skipped += 1;
            continue;
          }
          slots.push({
            id,
            date,
            period: template.start < "12:00" ? "morning" : template.start < "17:00" ? "afternoon" : "evening",
            label: formatSlotLabel(template),
            capacity: template.capacity,
            confirmed: 0,
            status: "open",
          });
          result.created += 1;
          if (!result.dates.includes(date)) result.dates.push(date);
        }
      }
      return result;
    },

    async listBookings(filter) {
      return bookings
        .filter((item) => (filter.date ? item.date === filter.date : true))
        .filter((item) => (!filter.status || filter.status === "all" ? true : item.status === filter.status))
        .map((item) => ({ ...item }));
    },

    async markBooking(bookingNo, status) {
      const booking = bookings.find((item) => item.bookingNo === bookingNo);
      if (!booking) throw new Error(`未找到预约 ${bookingNo}`);
      booking.status = status;
      return { ...booking };
    },

    async exportDailyBookings(date) {
      const rows = bookings.filter((item) => item.date === date);
      return { fileName: `visit-bookings-${date}.csv`, count: rows.length };
    },

    async listSyncExceptions() {
      return exceptions.map((item) => ({ ...item }));
    },

    async retrySyncException(id) {
      const record = exceptions.find((item) => item.id === id);
      if (!record) return { id, ok: false, message: "记录不存在，可能已被其他管理员处理" };
      record.retryCount += 1;
      record.lastAttemptAt = MOCK_NOW_LABEL;
      if (id === "SYNC-20261210-092") {
        return { id, ok: false, message: "目标组织不可写，需要管理员授权" };
      }
      return { id, ok: true, message: "已重新写入招商线索池" };
    },
  };
}

/** Shared singleton used by the pages; tests build an isolated instance with createMockApi(). */
export const siteOpsApi: SiteOpsApi = createMockApi();