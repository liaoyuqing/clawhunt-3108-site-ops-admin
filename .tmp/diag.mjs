import { chromium } from "playwright";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
await p.goto("http://127.0.0.1:3108/site-ops", { waitUntil: "networkidle" });
await p.locator("[data-testid='open-batch-dialog'] button").click();
await p.waitForSelector("[data-testid='batch-generate-form']");
await p.waitForTimeout(1200);
const box = await p.locator(".t-dialog").boundingBox();
const info = await p.evaluate(() => {
  const d = document.querySelector(".t-dialog");
  const body = document.querySelector(".t-dialog__body");
  const cs = d ? getComputedStyle(d) : null;
  return {
    dialog: d ? { cls: d.className, w: d.getBoundingClientRect().width, style: d.getAttribute("style") } : null,
    body: body ? { h: body.getBoundingClientRect().height, cls: body.className, scrollH: body.scrollHeight } : null,
    bg: cs ? cs.backgroundColor : null,
    opacity: cs ? cs.opacity : null,
  };
});
console.log(JSON.stringify({ box, info }, null, 2));
await p.screenshot({ path: ".tmp/dialog-diag.png" });
await b.close();