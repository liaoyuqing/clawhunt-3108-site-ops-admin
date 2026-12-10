import { describe, expect, it } from "vitest";
import { createMockApi } from "@/lib/api/site-ops-mock";

describe("排班 mock 服务", () => {
  it("关闭时段时返回将取消的已确认预约数量，并把预约置为已取消", async () => {
    const api = createMockApi();
    const result = await api.closeSlot("2026-12-14-0930-1100", "场地临时检修");
    expect(result.cancelledBookings).toBe(2);
    expect(result.slot.status).toBe("closed");
    expect(result.slot.closeReason).toBe("场地临时检修");

    const bookings = await api.listBookings({ date: "2026-12-14" });
    const cancelled = bookings.filter((item) => item.status === "cancelled").map((item) => item.bookingNo);
    expect(cancelled).toEqual(["BK-20261214-001", "BK-20261214-002"]);
  });

  it("批量生成会按星期过滤并跳过节假日", async () => {
    const api = createMockApi();
    const input = {
      startDate: "2026-12-21",
      endDate: "2026-12-25",
      weekdays: [1, 2, 3, 4, 5],
      templates: [{ start: "19:00", end: "20:30", capacity: 4 }],
      holidays: ["2026-12-24"],
    };
    const first = await api.generateSlots(input);
    expect(first.created).toBe(4);
    expect(first.skipped).toBe(0);
    expect(first.dates).not.toContain("2026-12-24");

    const second = await api.generateSlots(input);
    expect(second.created).toBe(0);
    expect(second.skipped).toBe(4);
  });
});

describe("同步异常 mock 服务", () => {
  it("单条重试会累加重试次数并返回结果，组织不可写的记录保持失败", async () => {
    const api = createMockApi();
    const ok = await api.retrySyncException("SYNC-20261210-091");
    expect(ok.ok).toBe(true);

    const rejected = await api.retrySyncException("SYNC-20261210-092");
    expect(rejected.ok).toBe(false);
    expect(rejected.message).toContain("管理员授权");

    const rows = await api.listSyncExceptions();
    expect(rows.find((row) => row.id === "SYNC-20261210-091")?.retryCount).toBe(3);
  });
});
