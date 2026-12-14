import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";

const candidates = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser"
].filter(Boolean);
const executablePath = candidates.find(candidate => fs.existsSync(candidate));
const browser = await chromium.launch({
  ...(executablePath ? { executablePath } : {}),
  headless: true,
  args: ["--no-proxy-server"]
});
const output = process.env.TEMP || os.tmpdir();
const base = process.env.TEST_BASE_URL || "http://127.0.0.1:8787";
const errors = [];
const page = await browser.newPage({ viewport: { width: 1440, height: 1050 }, deviceScaleFactor: 1 });
page.on("pageerror", error => errors.push(error.message));
await page.goto(base, { waitUntil: "networkidle" });
assert.match(await page.title(), /NodeLink/);
await page.screenshot({ path: `${output}/nodelink-desktop-empty.png`, fullPage: true });
await page.getByRole("button", { name: "填入示例" }).click();
await page.locator("#subscription-name").fill("我的中文订阅");
await page.locator("#subscription-days").fill("60");
await page.waitForFunction(() => document.getElementById("proxy-count").textContent === "3 个节点" && !document.getElementById("generate-button").disabled);
assert.equal(await page.locator("#generate-button").isEnabled(), true);
await page.screenshot({ path: `${output}/nodelink-desktop-preview.png`, fullPage: true });
await page.getByRole("button", { name: "生成订阅链接" }).click();
await page.locator("#result").waitFor({ state: "visible" });
const subscription = await page.locator("#subscription-url").inputValue();
assert.match(new URL(subscription).pathname, /^\/s\/[0-9a-f]{64}$/);
const response = await page.request.get(subscription);
assert.equal(response.status(), 200);
const yaml = await response.text();
assert.match(yaml, /Example|示例/);
assert.match(yaml, /MATCH,PROXY/);
assert.match(await page.locator("#result-description").textContent(), /我的中文订阅/);
assert.equal(response.headers()["content-disposition"], 'inline; filename="mihomo-subscription.yaml"; filename*=UTF-8\'\'%E6%88%91%E7%9A%84%E4%B8%AD%E6%96%87%E8%AE%A2%E9%98%85');
await page.locator("#subscription-name").fill("新的独立订阅");
await page.locator("#subscription-days").fill("999999999999");
await page.getByRole("button", { name: "生成订阅链接" }).click();
await page.waitForFunction(id => document.querySelector("#result").dataset.subscriptionId !== id, new URL(subscription).pathname.split("/").pop());
const longSubscription = await page.locator("#subscription-url").inputValue();
assert.notEqual(longSubscription, subscription);
assert.match(await page.locator("#result-description").textContent(), /新的独立订阅.*999999999999/);
assert.equal((await page.request.get(subscription)).status(), 200);
assert.equal((await page.request.get(longSubscription)).status(), 200);
await page.locator("#subscription-days").fill("0");
await page.getByRole("button", { name: "生成订阅链接" }).click();
assert.match(await page.locator("#generation-error").textContent(), /有效期必须/);
await page.locator("#subscription-days").fill("60");
await page.locator("#subscription-name").fill("我的中文订阅");
await page.getByRole("button", { name: "复制链接" }).click();
await page.waitForFunction(() => document.querySelector("#copy-button span").textContent === "已复制");
const downloadPromise = page.waitForEvent("download");
await page.getByRole("button", { name: "下载配置" }).click();
const download = await downloadPromise;
assert.equal(download.suggestedFilename(), "mihomo-subscription.yaml");
await page.screenshot({ path: `${output}/nodelink-desktop-result.png`, fullPage: true });
await page.locator("#links").fill("bad://input");
await page.waitForFunction(() => !document.getElementById("links-error").hidden);
assert.match(await page.locator("#links-error").textContent(), /不支持的协议/);
assert.equal(await page.locator("#result").isVisible(), false);

for (const width of [375, 768]) {
  await page.setViewportSize({ width, height: 900 });
  await page.getByRole("button", { name: "填入示例" }).click();
  await page.waitForFunction(() => document.getElementById("proxy-count").textContent === "3 个节点" && !document.getElementById("generate-button").disabled);
  const dimensions = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, viewport: innerWidth }));
  assert.ok(dimensions.scroll <= dimensions.viewport, `Horizontal overflow at ${width}px: ${dimensions.scroll}`);
  await page.screenshot({ path: `${output}/nodelink-${width}.png`, fullPage: true });
}
await page.setViewportSize({ width: 1440, height: 1050 });
await page.emulateMedia({ reducedMotion: "reduce" });
assert.equal(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches), true);
assert.deepEqual(errors, []);
await browser.close();
console.log(JSON.stringify({ result: "desktop and mobile UI passed", subscription, screenshots: ["nodelink-desktop-empty.png", "nodelink-desktop-preview.png", "nodelink-desktop-result.png", "nodelink-375.png", "nodelink-768.png"], directory: output }, null, 2));
