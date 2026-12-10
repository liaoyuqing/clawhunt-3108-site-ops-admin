import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ScheduleWeekView } from "@/components/site-ops/ScheduleWeekView";
import { createMockApi } from "@/lib/api/site-ops-mock";

const SLOT_WITH_TWO_CONFIRMED = "2026-12-14-0930-1100";
const SLOT_WITH_NONE = "2026-12-14-1400-1530";

describe("参观排班：关闭时段（AC1）", () => {
  it("关闭含 2 个已确认预约的时段时，确认框显示将取消 2 个预约并短信通知访客", async () => {
    const user = userEvent.setup();
    render(<ScheduleWeekView api={createMockApi()} />);

    const slot = await screen.findByTestId(`slot-${SLOT_WITH_TWO_CONFIRMED}`);
    expect(within(slot).getByTestId(`slot-confirmed-${SLOT_WITH_TWO_CONFIRMED}`)).toHaveTextContent(
      "已确认 2 个预约",
    );

    await user.click(within(screen.getByTestId(`slot-action-${SLOT_WITH_TWO_CONFIRMED}`)).getByRole("button", { name: "关闭时段" }));

    const warning = await screen.findByTestId("close-warning");
    expect(warning).toHaveTextContent("将取消 2 个预约并短信通知访客");

    // 关闭原因必填：未填写时确认按钮处于禁用态（TDesign 禁用态渲染为 div，需按样式判定）。
    expect(screen.getByText("确认关闭").closest(".t-button")).toHaveClass("t-is-disabled");

    await user.type(within(screen.getByTestId("close-reason-field")).getByRole("textbox"), "场地临时检修");
    const confirm = screen.getByRole("button", { name: "确认关闭" });
    await user.click(confirm);

    await waitFor(() => {
      expect(screen.getByTestId(`slot-reason-${SLOT_WITH_TWO_CONFIRMED}`)).toHaveTextContent("场地临时检修");
    });
    expect(screen.getByTestId("schedule-notice")).toHaveTextContent("取消 2 个预约");
  });

  it("关闭没有已确认预约的时段时，确认框不出现取消预约提醒", async () => {
    const user = userEvent.setup();
    render(<ScheduleWeekView api={createMockApi()} />);

    await screen.findByTestId(`slot-${SLOT_WITH_NONE}`);
    await user.click(within(screen.getByTestId(`slot-action-${SLOT_WITH_NONE}`)).getByRole("button", { name: "关闭时段" }));

    const warning = await screen.findByTestId("close-warning");
    expect(warning).toHaveTextContent("该时段暂无已确认预约");
    expect(warning).not.toHaveTextContent("将取消");
  });
});
