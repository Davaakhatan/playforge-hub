import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const output = process.env.CAPTURE_DIR || "dist/tidebreak-qa";
mkdirSync(output, { recursive: true });
const base = process.env.STUDIO_URL || "http://127.0.0.1:3000";
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: [
      "--no-sandbox",
      "--enable-unsafe-swiftshader",
      "--use-gl=angle",
      "--use-angle=swiftshader",
    ],
  });
  try {
    let page = await browser.newPage({ viewport: { width: 960, height: 640 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.addInitScript(() =>
      localStorage.setItem(
        "tidebreak.v1",
        JSON.stringify({ quality: "low", difficulty: 1 }),
      ),
    );
    await page.goto(base + "/tidebreak/index.html?qa");
    await page.getByRole("button", { name: "Begin journey" }).click();
    await page.getByRole("button", { name: "Enter the chapter" }).click();
    await page.waitForTimeout(1000);
    let start = await page.evaluate(() => tidebreak.sim.player.z);
    await page.keyboard.down("KeyW");
    await page.waitForFunction(
      () => tidebreak.sim.player.z < 18,
      {},
      { timeout: 20000 },
    );
    await page.keyboard.up("KeyW");
    let after = await page.evaluate(() => tidebreak.sim.player.z);
    if (after >= start - 2)
      throw Error("Movement failed " + start + " " + after);
    await page.keyboard.press("Escape");
    if ((await page.evaluate(() => tidebreak.mode)) === "play")
      throw Error("Pause failed");
    await page.getByRole("button", { name: "Resume", exact: true }).click();
    await page.screenshot({ path: output + "/desktop.jpg" });
    for (let ch = 0; ch < 6; ch++) {
      await page.evaluate((ch) => {
        tidebreak.save.unlocked = 5;
        tidebreak.save.checkpoint = null;
        tidebreak.start(ch, false);
        tidebreak.view.yaw = 0.3;
      }, ch);
      await page.waitForFunction(ch=>{
        const game=window.tidebreak;
        return game?.sim.ch===ch && document.querySelector('#chapter').textContent.trim()==='/ 0'+(ch+1) && !game.view.renderer.getContext().isContextLost();
      },ch,{timeout:30000});
      const r = await page.evaluate(() => ({
        ch: tidebreak.sim.ch,
        calls: tidebreak.view.renderer.info.render.calls,
        triangles: tidebreak.view.renderer.info.render.triangles,
        geos: tidebreak.view.renderer.info.memory.geometries,
      }));
      console.log(r);
      if (ch === 5) {
        await page.evaluate(() => {
          tidebreak.sim.player.z = -80;
          tidebreak.view.zoom = 21;
          tidebreak.view.pitch = 0.45;
        });
        await page.waitForTimeout(1000);
        await page.screenshot({ path: output + "/finale.jpg" });
      }
    }
    await page.evaluate(() => {
      tidebreak.start(0, false);
      document.querySelector("#hud").hidden = true;
      tidebreak.view.yaw = 0.52;
      tidebreak.view.zoom = 21;
      tidebreak.view.pitch = 0.4;
    });
    await page.waitForTimeout(1300);
    await page.screenshot({ path: output + "/cover.png" });
    await page.close();
    page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() =>
      localStorage.setItem(
        "tidebreak.v1",
        JSON.stringify({ quality: "low", difficulty: 1 }),
      ),
    );
    await page.goto(base + "/tidebreak/index.html?qa");
    await page.waitForFunction(() => window.tidebreak?.view);
    await page.evaluate(() => {
      tidebreak.start(0, false);
    });
    await page.waitForTimeout(500);
    await page.screenshot({ path: output + "/mobile.jpg" });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    );
    if (overflow) throw Error("Mobile overflow");
    await page.locator("[data-key=jump]").tap();
    await page.waitForFunction(() => tidebreak.sim.player.y > 0);
    console.log({ errors });
    if (errors.length) throw Error("Browser errors");
  } finally {
    await browser.close();
  }
})();
