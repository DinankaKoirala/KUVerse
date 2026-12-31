import { chromium } from "playwright-core";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const executablePath = [
  process.env.KUVERSE_BROWSER,
  "C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/chromium",
  "/usr/bin/google-chrome",
].find((s) => s && existsSync(s));
const browser = await chromium.launch({
  executablePath,
  args: ["--enable-unsafe-swiftshader"],
});

const base =
  process.env.KUVERSE_URL ||
  pathToFileURL(resolve("dist/Play KUVerse.html")).href;

try {
  const page = await browser.newPage({
    viewport: { width: 1050, height: 620 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name) => page.getByRole("button", { name, exact: true });
  const key = (k) => page.keyboard.press(k);
  const frame = async () =>
    JSON.parse(await page.locator("canvas").first().getAttribute("data-frame"));
  page.setDefaultTimeout(8000);
  await page.goto(base);
  await page.waitForSelector("canvas[data-frame]");
  await button("Map").click();
  await page
    .locator(".destinations button")
    .filter({ hasText: "Hall pool" })
    .click();
  await page.waitForFunction(
    () =>
      JSON.parse(document.querySelector("canvas[data-frame]").dataset.frame)
        .x === -81,
  );
  const start = await frame();
  await key("c");
  await page.locator(".avatars button").filter({ hasText: "jetpack" }).click();
  await page.keyboard.down("Space");
  await page.waitForFunction(
    (y) =>
      JSON.parse(document.querySelector("canvas[data-frame]").dataset.frame).y >
      y + 8,
    start.y,
  );
  await page.keyboard.up("Space");
  await key("m");
  await button("Survey").click();
  await button("Campus atlas").click();
  await page
    .locator(".destinations button")
    .filter({ hasText: "KU Library" })
    .click();
  await key("k");
  for (const name of ["Sunset", "Mist", "Classic", "Anime"]) {
    await button(name).click();
    assert.equal(await button(name).getAttribute("aria-pressed"), "true");
  }
  const walkers = page.getByLabel("Campus pedestrians");
  await walkers.check();
  await key("Escape");
  await page.waitForFunction(
    () =>
      JSON.parse(document.querySelector("canvas[data-frame]").dataset.frame)
        .npcs > 0,
  );
  await key("k");
  await button("Reset settings").click();
  assert.equal(await walkers.isChecked(), false);
  assert.deepEqual(errors, []);
  console.log("Flight, atlas, color modes, pedestrians and reset passed");
} finally {
  await browser.close();
}
