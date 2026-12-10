import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SyncExceptionsTab } from "@/components/site-ops/SyncExceptionsTab";
import { createMockApi } from "@/lib/api/site-ops-mock";

const BATCH_IDS = ["SYNC-20261210-091", "SYNC-20261210-093", "SYNC-20261210-095"];

describe("同步异常：批量重试（AC3）", () => {
  it("勾选 3 条异常并批量重试后，mock 恰好收到 3 次重试请求且参数为这三个编号", async () => {
    const user = userEvent.setup();
    const api = createMockApi();
    const retry = vi.spyOn(api, "retrySyncException");
    render(<SyncExceptionsTab api={api} />);

    await screen.findByTestId(`select-sync-${BATCH_IDS[0]}`);
    for (const id of BATCH_IDS) {
      await user.click(within(screen.getByTestId(`select-sync-${id}`)).getByRole("checkbox"));
    }
    expect(screen.getByTestId("selected-count")).toHaveTextContent("已勾选 3 条");

    await user.click(within(screen.getByTestId("batch-retry")).getByRole("button", { name: /批量重试/ }));

    await waitFor(() => {
      expect(retry).toHaveBeenCalledTimes(3);
    });
    expect(retry.mock.calls.map(([id]) => id)).toEqual(BATCH_IDS);
    expect(screen.getByTestId("sync-result-message")).toHaveTextContent("提交 3 条，成功 3 条，失败 0 条");
  });

  it("单条重试只调用一次，并把结果以消息提示", async () => {
    const user = userEvent.setup();
    const api = createMockApi();
    const retry = vi.spyOn(api, "retrySyncException");
    render(<SyncExceptionsTab api={api} />);

    const rowAction = await screen.findByTestId("retry-SYNC-20261210-095");
    await user.click(within(rowAction).getByRole("button", { name: "重试" }));

    await waitFor(() => {
      expect(retry).toHaveBeenCalledTimes(1);
    });
    expect(retry).toHaveBeenCalledWith("SYNC-20261210-095");
    expect(screen.getByTestId("sync-result-message")).toHaveTextContent("已重新写入招商线索池");
    expect(screen.getByTestId("retry-count-SYNC-20261210-095")).toHaveTextContent("1");
  });
});
