// Captures the four review screenshots of the official-site management console.
// Start the server first, then pass its address through SHOT_BASE_URL.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright";

const BASE_URL = process.env.SHOT_BASE_URL ?? "http://127.0.0.1:3108";
const OUT_DIR = path.resolve("docs/screenshots");
const VIEWPORT = { width: 1366, height: 768 };

function findLocalChromium() {
  const roots = [
    process.env.PLAYWRIGHT_BROWSERS_PATH,
    path.join(os.homedir(), "AppData", "Local", "ms-playwright"),
    path.join(os.homedir(), ".cache", "ms-playwright"),
    "/root/.cache/ms-playwright",
  ].filter(Boolean);

  const executables = [
    path.join("chrome-win64", "chrome.exe"),
    path.join("chrome-win", "chrome.exe"),
    path.join("chrome-linux64", "chrome"),
    path.join("chrome-linux", "chrome"),
    path.join("chrome-mac", "Chromium.app", "Contents", "MacOS", "Chromium"),
  ];

  for (const root of roots) {
    if (!fs.existsSync(root)) continue;
    const builds = fs
      .readdirSync(root)
      .filter((entry) => entry.startsWith("chromium-"))
      .sort()
      .reverse();
    for (const build of builds) {
      for (const executable of executables) {
        const candidate = path.join(root, build, executable);
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  }
  return undefined;
}

async function launchBrowser() {
  try {
    return await chromium.launch();
  } catch {
    const executablePath = findLocalChromium();
    if (!executablePath) throw new Error("No Chromium build found for Playwright");
    return chromium.launch({ executablePath });
  }
}

function pngSize(file) {
  const buffer = fs.readFileSync(file);
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const browser = await launchBrowser();
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    locale: "zh-CN",
    timezoneId: "Asia/Shanghai",
  });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(error.message));

  await page.goto(BASE_URL + "/site-ops", { waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="week-grid"]');

  const results = [];
  const capture = async (name, extra) => {
    const file = path.join(OUT_DIR, name);
    await page.screenshot({ path: file, fullPage: false });
    const size = pngSize(file);
    assert(
      size.width === VIEWPORT.width && size.height === VIEWPORT.height,
      name + " is " + size.width + "x" + size.height,
    );
    results.push({ file, size, bytes: fs.statSync(file).size, extra });
  };

  // 1) Week view of the visit schedule.
  const dayColumns = await page.locator('[data-testid^="day-column-"]').count();
  const closedSlots = await page.locator('[data-testid="slot-status-2026-12-16-1600-1730"]', { hasText: '已关闭' }).count();
  const ac1Slot = page.locator('[data-testid="slot-2026-12-14-0930-1100"]');
  assert(dayColumns === 7, "expected 7 day columns, got " + dayColumns);
  assert(closedSlots === 1, "expected the demo closed slot in the visible week");
  assert(
    (await ac1Slot.innerText()).includes("已确认 2 个预约"),
    "2026-12-14 morning slot should hold 2 confirmed bookings",
  );
  await capture("01-visit-schedule-week.png", {
    dayColumns,
    closedSlots,
    ac1Slot: (await ac1Slot.innerText()).replace(/\s+/g, " "),
  });

  // 2) Batch generate dialog.
  await page.locator('[data-testid="open-batch-dialog"] button').click();
  await page.waitForSelector('[data-testid="batch-generate-form"]');
  // Let the zoom-in transition finish before capturing, otherwise the dialog is translucent.
  await page.waitForTimeout(700);
  const weekdays = await page.locator('[data-testid="weekday-group"] input[type=checkbox]').count();
  assert(weekdays === 7, "expected 7 weekday checkboxes, got " + weekdays);
  assert(await page.locator('[data-testid="date-range"]').isVisible(), 'date range is missing');
  assert(await page.locator('[data-testid="holiday-select"]').isVisible(), 'holiday multi-select is missing');
  assert(await page.locator('[data-testid="slot-template-0"]').isVisible(), 'slot template row is missing');
  await capture("02-batch-generate-dialog.png", { weekdays, templates: 1 });
  await page.locator('.t-dialog__footer button', { hasText: '取消' }).click();
  await page.waitForSelector('[data-testid="batch-generate-form"]', { state: 'detached' });

  // 3) Booking roster with masked visitors.
  await page.locator('.t-tabs__nav-item', { hasText: '预约名单' }).click();
  await page.waitForSelector('[data-testid="visitor-BK-20261214-001"]');
  await page.waitForTimeout(400);
  const visitorCells = page.locator('[data-testid^="visitor-"]');
  const visitorCount = await visitorCells.count();
  assert(visitorCount === 4, "expected 4 bookings for the demo day, got " + visitorCount);
  const visitorText = await visitorCells.allInnerTexts();
  const plainPhone = /1[3-9]\d{9}/;
  assert(
    visitorText.every((text) => !plainPhone.test(text)),
    "visitor cell contains a plain mobile number",
  );
  assert(visitorText.every((text) => text.includes("*")), "visitor cell is not masked");
  const pageText = await page.locator('body').innerText();
  assert(!plainPhone.test(pageText), "page contains a plain mobile number");
  await capture("03-booking-roster.png", { visitorCount, maskedSample: visitorText[0] });

  // 4) Sync exceptions queue.
  await page.locator('.t-tabs__nav-item', { hasText: '同步异常' }).click();
  await page.waitForSelector('[data-testid="sync-table"]');
  await page.waitForTimeout(400);
  const syncRows = await page.locator('[data-testid^="select-sync-"]').count();
  assert(syncRows === 5, "expected 5 sync exceptions, got " + syncRows);
  const batchDisabled = await page.locator('[data-testid="batch-retry"] .t-button.t-is-disabled').count();
  assert(batchDisabled === 1, "batch retry should stay disabled before any selection");
  await capture("04-sync-exceptions.png", { syncRows });

  await context.close();
  await browser.close();

  for (const result of results) {
    console.log(
      [
        path.relative(process.cwd(), result.file),
        result.size.width + "x" + result.size.height,
        result.bytes + " bytes",
        Object.entries(result.extra)
          .map(([key, value]) => key + "=" + String(value))
          .join(" "),
        "console errors=" + (consoleErrors.length ? consoleErrors.join(" | ") : "none"),
      ].join(" | "),
    );
  }

  if (consoleErrors.length) {
    console.error("Console errors captured: " + consoleErrors.join(" | "));
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
