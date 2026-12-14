// Run against an already packaged local server with Chromium installed.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const base = process.env.STUDIO_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--disable-gpu"],
});
const games = JSON.parse(readFileSync("catalog/studio.json", "utf8"));
try {
  for (const { url, slug } of games.filter((g) =>
    g.url.startsWith("/studio/"),
  )) {
    const page = await browser.newPage({
      viewport: { width: 844, height: 390 },
      hasTouch: true,
    });
    const faults = [];
    page.on("pageerror", (e) => faults.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) faults.push(r.url());
    });
    await page.goto(new URL(url, base).href);
    const active = (name) =>
      page.waitForFunction(
        (key) => window.playforge?.scene.isActive(key),
        name,
        { timeout: 15000 },
      );
    await active("MenuScene");
    async function tap(pattern) {
      const [x, y] = await page.evaluate((pattern) => {
        const game = window.playforge,
          rect = game.canvas.getBoundingClientRect();
        const children = game.scene.getScenes(true)[0].children.list;
        const found = children.find(
          (o) =>
            o.visible &&
            (new RegExp(pattern, "i").test(o.text || "") ||
              o.list?.some((i) => new RegExp(pattern, "i").test(i.text || ""))),
        );
        if (!found) throw Error(pattern);
        return [
          rect.left + (found.x * rect.width) / game.scale.width,
          rect.top + (found.y * rect.height) / game.scale.height,
        ];
      }, pattern);
      await page.touchscreen.tap(x, y);
    }
    await page.waitForTimeout(750);
    await tap(
      "^START|BREACH FIRST|^2 PLAYERS|ENTER CRYPT|DEFEND|FIGHT|ENTER THE|\\[ START|^BEGIN|PLAY GAME",
    );
    if (slug === "zombie-quarantine") {
      await active("IntroScene");
      await page.waitForTimeout(400);
      await tap("^SKIP$");
    }
    await active("GameScene");
    await page.locator("#guide").tap();
    assert(await page.locator("dialog").isVisible());
    await page.locator("#back").tap();
    if (slug === "graveyard-horror") {
      assert(
        await page.evaluate(() => {
          const s = window.playforge.scene.getScene("GameScene");
          s.keysCollected = s.keysNeeded;
          s.tryEscape(s.player, s.gate);
          const count = s.time._active.length + s.time._pendingInsertion.length;
          s.tryEscape(s.player, s.gate);
          s.caughtByEnemy({});
          s.sanityDeath();
          return (
            s.escaped &&
            !s.caught &&
            s.physics.world.isPaused &&
            s.time._active.length + s.time._pendingInsertion.length === count
          );
        }),
      );
    }
    if (slug === "graveyard-puzzle") {
      for (let level = 1; level <= 12; level++) {
        await page.waitForFunction((l) => {
          const s = window.playforge.scene.getScene("GameScene");
          return s.level === l && !s.solved;
        }, level);
        assert(
          await page.evaluate(() => {
            const s = window.playforge.scene.getScene("GameScene");
            for (let i = 0; i < s.grid.length; i++)
              if (s.grid[i] !== s.target[i]) {
                const j = s.grid.findIndex(
                  (v, k) => k > i && v === s.target[i],
                );
                s.selectTile(s.tiles[i]);
                s.selectTile(s.tiles[j]);
              }
            return s.solved;
          }),
        );
        await tap(level === 12 ? "ALL 12" : "NEXT LEVEL");
      }
      await active("MenuScene");
    }
    if (slug === "graveyard-shooter") {
      await page.evaluate(() => {
        const s = window.playforge.scene.getScene("GameScene");
        s.time.timeScale = 8;
        s.physics.world.pause();
      });
      await page.waitForFunction(
        () =>
          window.playforge.scene.getScene("GameScene").enemies.getLength() ===
          8,
      );
      assert.equal(
        await page.evaluate(() => {
          const s = window.playforge.scene.getScene("GameScene");
          for (const e of s.enemies.getChildren().slice())
            s.hitEnemy({ active: true, disableBody() {} }, e);
          return s.wave;
        }),
        2,
      );
    }
    if (slug === "space-station-escape")
      assert(
        await page.evaluate(() => {
          const s = window.playforge.scene.getScene("GameScene");
          return Array.from({ length: 11 }, (_, i) =>
            s.getLevelData(i + 1, 1280, 720),
          ).every(
            (l) =>
              l.parts.length &&
              [...l.parts, ...l.powerups, l.exit].every(
                (p) => p.x > 0 && p.x < 1280 && p.y > 0 && p.y < 720,
              ),
          );
        }),
      );
    assert.deepEqual(faults, []);
    console.log(slug, "passed");
    await page.close();
  }
} finally {
  await browser.close();
}
