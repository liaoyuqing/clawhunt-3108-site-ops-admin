import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { BookingListTab } from "@/components/site-ops/BookingListTab";
import { createMockApi } from "@/lib/api/site-ops-mock";

describe("预约名单：访客打码（AC2）", () => {
  it("列表中的访客姓名与手机号均为打码形态，页面不出现明文手机号", async () => {
    render(<BookingListTab api={createMockApi()} />);

    const cells = await screen.findAllByTestId(/^visitor-/);
    expect(cells.length).toBe(4);

    for (const cell of cells) {
      const lines = Array.from(cell.querySelectorAll("p")).map((node) => node.textContent ?? "");
      expect(lines[0]).toMatch(/^[\u4e00-\u9fa5]\*+[\u4e00-\u9fa5]?$/);
      expect(lines[1]).toMatch(/^\d{3}\*{4}\d{4}$/);
    }

    const firstCell = screen.getByTestId("visitor-BK-20261214-001");
    expect(firstCell).toHaveTextContent("张*明");
    expect(firstCell).toHaveTextContent("138****0001");

    expect(screen.queryByText("张伟明")).toBeNull();
    expect(screen.queryByText("13800000001")).toBeNull();
    expect(document.body.textContent ?? "").not.toMatch(/1[3-9]\d{9}/);
  });

  it("行内标记到访后状态列更新为已到访", async () => {
    const user = userEvent.setup();
    render(<BookingListTab api={createMockApi()} />);

    const actions = await screen.findByTestId("booking-actions-BK-20261214-001");
    await user.click(within(actions).getByRole("button", { name: "标记到访" }));

    await waitFor(() => {
      expect(screen.getByTestId("status-BK-20261214-001")).toHaveTextContent("已到访");
    });
    expect(screen.getByTestId("booking-notice")).toHaveTextContent("已标记为已到访");
    expect(screen.queryByTestId("booking-actions-BK-20261214-001")).toBeNull();
  });

  it("导出当日名单需要二次确认，确认后提示导出条数", async () => {
    const user = userEvent.setup();
    render(<BookingListTab api={createMockApi()} />);

    await screen.findByTestId("visitor-BK-20261214-001");
    await user.click(within(screen.getByTestId("open-export-dialog")).getByRole("button", { name: "导出当日名单" }));

    expect(await screen.findByText(/将导出 2026-12-14 的 4 条预约记录/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "确认导出" }));

    await waitFor(() => {
      expect(screen.getByTestId("booking-notice")).toHaveTextContent("已导出 4 条预约");
    });
  });
});
