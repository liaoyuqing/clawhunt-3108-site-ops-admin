import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { BatchGenerateDialog } from "@/components/site-ops/BatchGenerateDialog";
import { createMockApi } from "@/lib/api/site-ops-mock";

describe("批量生成时段弹窗", () => {
  it("包含日期范围、星期多选、可增删的时段模板与节假日多选", async () => {
    const user = userEvent.setup();
    render(<BatchGenerateDialog visible api={createMockApi()} onClose={() => {}} onGenerated={() => {}} />);

    expect(screen.getByTestId("date-range")).toBeInTheDocument();
    expect(screen.getByTestId("weekday-group")).toBeInTheDocument();
    expect(screen.getByTestId("holiday-select")).toBeInTheDocument();
    expect(screen.getByTestId("slot-template-0")).toBeInTheDocument();

    await user.click(within(screen.getByTestId("add-template")).getByRole("button", { name: "新增时段" }));
    expect(screen.getByTestId("slot-template-1")).toBeInTheDocument();

    await user.click(within(screen.getByTestId("remove-template-1")).getByRole("button", { name: /删除时段 2/ }));
    await waitFor(() => {
      expect(screen.queryByTestId("slot-template-1")).toBeNull();
    });
  });

  it("勾选周六后生成，星期列表包含周六并透传时段模板", async () => {
    const user = userEvent.setup();
    const api = createMockApi();
    const generate = vi.spyOn(api, "generateSlots");
    const onGenerated = vi.fn();
    render(<BatchGenerateDialog visible api={api} onClose={() => {}} onGenerated={onGenerated} />);

    const weekdayGroup = screen.getByTestId("weekday-group");
    const boxes = within(weekdayGroup).getAllByRole("checkbox");
    await user.click(boxes[5] as HTMLElement);

    await user.click(screen.getByRole("button", { name: "生成时段" }));

    await waitFor(() => {
      expect(generate).toHaveBeenCalledTimes(1);
    });
    const input = generate.mock.calls[0]?.[0];
    expect(input?.weekdays).toEqual([1, 2, 3, 4, 5, 6]);
    expect(input?.templates).toHaveLength(1);
    expect(input?.holidays).toEqual([]);
    expect(onGenerated).toHaveBeenCalledTimes(1);
  });
});
