import { describe, expect, it } from "vitest";
import { isoWeekday, maskPhone, maskVisitorName, weekRangeLabel } from "@/lib/format";

describe("访客信息打码", () => {
  it("保留姓氏与末字，其余字符用星号替代", () => {
    expect(maskVisitorName("张伟明")).toBe("张*明");
    expect(maskVisitorName("李娜")).toBe("李*");
    expect(maskVisitorName("欧阳明")).toBe("欧*明");
  });

  it("手机号只保留前三位与后四位", () => {
    expect(maskPhone("13800000001")).toBe("138****0001");
    expect(maskPhone("138-0000-0009")).toBe("138****0009");
  });
});

describe("周视图日期工具", () => {
  it("周一是 ISO 星期 1，周区间覆盖周一到周日", () => {
    expect(isoWeekday("2026-12-14")).toBe(1);
    expect(isoWeekday("2026-12-20")).toBe(7);
    expect(weekRangeLabel("2026-12-14")).toContain("2026/12/14");
    expect(weekRangeLabel("2026-12-14")).toContain("2026/12/20");
  });
});
