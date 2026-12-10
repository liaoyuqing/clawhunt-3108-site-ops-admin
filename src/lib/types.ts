export type SlotPeriod = "morning" | "afternoon" | "evening";

export type SlotStatus = "open" | "closed";

export interface VisitSlot {
  id: string;
  date: string;
  period: SlotPeriod;
  label: string;
  capacity: number;
  /** Confirmed bookings currently held for this slot; derived from the booking list. */
  confirmed: number;
  status: SlotStatus;
  closeReason?: string;
}

export type BookingStatus = "confirmed" | "visited" | "no_show" | "cancelled";

export type Booking = {
  bookingNo: string;
  slotId: string;
  date: string;
  visitTime: string;
  visitorName: string;
  visitorPhone: string;
  company: string;
  headcount: number;
  purpose: string;
  status: BookingStatus;
  source: string;
};

export type SyncException = {
  id: string;
  source: string;
  lastError: string;
  retryCount: number;
  lastAttemptAt: string;
  payloadDigest: string;
};

export interface SlotTemplate {
  start: string;
  end: string;
  capacity: number;
}

export interface GenerateSlotsInput {
  startDate: string;
  endDate: string;
  /** ISO weekday numbers, Monday = 1 ... Sunday = 7. */
  weekdays: number[];
  templates: SlotTemplate[];
  /** ISO dates that must be skipped even when the weekday matches. */
  holidays: string[];
}

export interface GenerateSlotsResult {
  created: number;
  skipped: number;
  dates: string[];
}

export interface BookingFilter {
  date?: string;
  status?: BookingStatus | "all";
}

export interface CloseSlotResult {
  slot: VisitSlot;
  cancelledBookings: number;
}

export interface RetryResult {
  id: string;
  ok: boolean;
  message: string;
}

export interface ExportResult {
  fileName: string;
  count: number;
}
