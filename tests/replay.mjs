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

const { worlds, places } = await import("../src/types.ts");
const base =
  process.env.KUVERSE_URL ||
  pathToFileURL(resolve("dist/Play KUVerse.html")).href;
const shots = process.env.KUVERSE_SHOTS;
async function replay(mobile) {
  const viewport = mobile
    ? { width: 844, height: 390 }
    : { width: 1366, height: 768 };
  const page = await browser.newPage({
    viewport,
    isMobile: mobile,
    hasTouch: mobile,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error" && /shader|WebGL/i.test(msg.text()))
      errors.push(msg.text().slice(0, 400));
  });
  const frame = () =>
    page.locator(".scene").evaluate((el) => JSON.parse(el.dataset.frame));
  const press = async (name) => {
    const b = page.getByRole("button", { name, exact: true });
    if (mobile) await b.tap();
    else await b.click();
  };
  const shot = async (name) => {
    if (shots)
      await page.screenshot({
        path: resolve(shots, name + (mobile ? "-touch" : "") + ".png"),
      });
  };
  const ready = () =>
    page.waitForSelector("#boot", { state: "detached", timeout: 25000 });
  const wait = async (name, value) =>
    page.waitForFunction(
      ([name, value]) =>
        JSON.parse(document.querySelector(".scene").dataset.frame)[name] ===
        value,
      [name, value],
      { timeout: 8000 },
    );
  await page.goto(base);
  await shot("load");
  await ready();
  await shot("menu");
  for (const w of [worlds.grounds, worlds.library]) {
    if (w.id === "library") {
      await press("Map");
      await press("Go to KU Library");
      await page.waitForURL("**/*?area=library");
      await ready();
    }
    if (mobile && w.id === "library") await press("Free roam");
    else await press("Start run");
    await page.waitForTimeout(2150);
    await shot(w.id + "-start");
    const start = await frame();
    assert.equal(start.character, "dog");
    if (!mobile) {
      await page.keyboard.press("Space");
      await page.waitForFunction(
        () =>
          JSON.parse(document.querySelector(".scene").dataset.frame).clearance >
          0.23,
      );
      await page.waitForTimeout(800);
      // Steer through the same drag and key input handlers used by a player.
      await page.mouse.move(416, 275);
      await page.mouse.down();
      await page.evaluate((route) => {
        const scene = document.querySelector(".scene");
        window.framesLog = [];
        let x = 416;
        const watcher = new MutationObserver(() => {
          const f = JSON.parse(scene.dataset.frame);
          window.framesLog.push(f);
          const wp = route[f.checkpoint];
          if (!wp) {
            watcher.disconnect();
            return;
          }
          const delta = Math.atan2(wp[0] - f.x, f.z - wp[1]) - f.yaw;
          x += Math.atan2(Math.sin(delta), Math.cos(delta)) / 0.0046;
          scene.dispatchEvent(
            new PointerEvent("pointermove", {
              clientX: x,
              clientY: 275,
              pointerId: 1,
              pointerType: "mouse",
            }),
          );
        });
        watcher.observe(scene, {
          attributes: true,
          attributeFilter: ["data-frame"],
        });
      }, w.route);
      await page.keyboard.down("Shift");
      await page.keyboard.down("w");
      try {
        await page.waitForSelector(".finish", { timeout: 55000 });
      } catch (e) {
        console.log("Course stopped", await frame(), errors);
        await shot("blocked");
        throw e;
      }
      await page.keyboard.up("w");
      await page.keyboard.up("Shift");
      await page.mouse.up();
      const f = await frame();
      assert.equal(f.checkpoint, w.route.length);
      assert.ok(f.best > 0);
      const metrics = await page.evaluate(() => {
        const a = window.framesLog;
        return {
          meanFps: a.reduce((s, r) => s + r.fps, 0) / a.length,
          meanTriangles: a.reduce((s, r) => s + r.triangles, 0) / a.length,
          maxCalls: Math.max(...a.map((r) => r.calls)),
        };
      });
      console.log(w.id, f.time, metrics);
      await shot(w.id + "-finish");
      await press("Run again");
      await wait("checkpoint", 1);
      await page.mouse.wheel(0, 1700);
      await page.waitForTimeout(750);
      await shot(w.id + "-aerial");
      await page.keyboard.press("r");
      await page.waitForTimeout(250);
    } else {
      const cdp = await page.context().newCDPSession(page);
      const touch = (type, ...touchPoints) =>
        cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
      const stick = await page.locator("#stick").boundingBox();
      const point = {
        id: 1,
        x: stick.x + stick.width / 2,
        y: stick.y + stick.height / 2 - 35,
      };
      await press("Toggle run");
      await touch("touchStart", point);
      await page.waitForTimeout(900);
      await touch("touchEnd");
      await page.waitForTimeout(220);
      const after = await frame();
      assert.ok(Math.hypot(after.x - start.x, after.z - start.z) > 2);
      if (w.id === "library") assert.equal(after.checkpoint, 0);
      console.log("Touch", w.id, after.fps, after.triangles);
    }
    await press("Character");
    await press("aadi");
    await wait("character", "aadi");
    await press("Character");
    await press("maya");
    await wait("character", "maya");
    await press("Character");
    await press("dog");
    await wait("character", "dog");
    await press("Map");
    await press("Locate");
    await shot(w.id + "-map");
    await press("Fit");
    await press("Close");
    for (const mode of ["first", "overhead", "third"]) {
      await press("Change view");
      await wait("camera", mode);
    }
    await press("Settings");
    await press("medium");
    await press("Close");
    await wait("preset", "medium");
    if (w.id === "grounds") {
      for (const [key, label, value] of [
        ["pbr", "2 · PBR surfaces", false],
        ["atmosphere", "1 · Daylight and haze", false],
        ["pbr", "2 · PBR surfaces", true],
        ["atmosphere", "1 · Daylight and haze", true],
      ]) {
        await press("Settings");
        const toggle = page.getByRole("checkbox", { name: label });
        if (mobile) await toggle.tap();
        else await toggle.click();
        await press("Close");
        await wait(key, value);
      }
      await press("Settings");
      await press("potato");
      await press("Close");
      await wait("pbr", false);
      await wait("atmosphere", false);
    }
    await press("Settings");
    await press("Reset settings");
    await press("Close");
    await wait("preset", "low");
    await press("Speed");
    await press("12×");
    await press("Close");
    await wait("multiplier", 12);
    await press("Map");
    const pin = page.locator(".destinations button").first();
    if (mobile) await pin.tap();
    else await pin.click();
    await wait("x", places[0].pos[0]);
    await wait("checkpoint", 0);
    await page.waitForTimeout(550);
    await shot(w.id + "-quad");
    if (!mobile) {
      await page.keyboard.down("w");
      await page.waitForFunction(
        () =>
          JSON.parse(document.querySelector(".scene").dataset.frame).speed > 25,
        null,
        { timeout: 4000 },
      );
      await page.keyboard.up("w");
      await press("Map");
      const map = page.locator("canvas[width='1800']");
      await map.click({ position: { x: 16, y: 16 } });
      await press("Teleport here");
      await page
        .getByText("Choose open ground inside the campus boundary.")
        .waitFor({ timeout: 4000 });
      const rect = await map.boundingBox();
      const [x, z] = places[6].pos;
      await map.click({
        position: {
          x: rect.width * (0.5 + (x - w.center[0]) / w.span),
          y: rect.height * 0.5 + (rect.width * (z - w.center[1])) / w.span,
        },
      });
      await wait("x", x);
      await wait("z", z);
      await press("Map");
      const crop = await map.boundingBox();
      await map.click({
        position: {
          x: crop.width * (0.5 + (-80 - w.center[0]) / w.span),
          y: crop.height * 0.5 + (crop.width * (-61 - w.center[1])) / w.span,
        },
      });
      await press("Teleport here");
      await page.waitForFunction(
        () => {
          const f = JSON.parse(document.querySelector(".scene").dataset.frame);
          return Math.hypot(f.x + 80, f.z + 61) < 2 && f.checkpoint === 0;
        },
        null,
        { timeout: 4000 },
      );
    }
    await press("Speed");
    await press("1×");
    await press("Close");
    await wait("multiplier", 1);
  }
  if (!mobile) {
    await page.reload();
    await ready();
    assert.ok((await frame()).best > 0);
  }
  assert.deepEqual(errors, []);
  await page.close();
}
try {
  await replay(false);
  await replay(true);
} finally {
  await browser.close();
}
