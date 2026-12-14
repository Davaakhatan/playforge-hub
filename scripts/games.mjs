import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { build } from "esbuild";
const revision = "854e09beb7700548406f9ee67bd3df8ff787ec4b";
const catalog = JSON.parse(fs.readFileSync("catalog/studio.json", "utf8"));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "forge-"));
const src = path.resolve(process.env.GAME_SOURCE || tmp);
const out = "public/studio";
try {
  if (!process.env.GAME_SOURCE) {
    const response = await fetch(
      "https://codeload.github.com/Davaakhatan/playforge-games/tar.gz/" +
        revision,
      { signal: AbortSignal.timeout(90000) },
    );
    if (!response.ok) throw Error("Game download failed " + response.status);
    execFileSync("tar", ["-xzf", "-", "--strip-components=1", "-C", tmp], {
      input: Buffer.from(await response.arrayBuffer()),
    });
  }
  const html = fs.readFileSync(path.join(src, "platform/index.html"), "utf8");
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  fs.copyFileSync(
    "node_modules/phaser/dist/phaser.min.js",
    out + "/phaser.min.js",
  );
  fs.copyFileSync(
    "node_modules/phaser/LICENSE.md",
    out + "/phaser-license.txt",
  );
  fs.copyFileSync(path.join(src, "platform/runtime.js"), out + "/runtime.js");
  for (const { slug, longDescription, url } of catalog) {
    if (!url.startsWith("/studio/")) continue;
    const dir = path.join(
      src,
      slug === "space-station-escape" ? "space-platformer" : slug,
    );
    const dest = out + "/" + slug;
    fs.mkdirSync(dest);
    if (fs.existsSync(dir + "/public"))
      fs.cpSync(dir + "/public", dest, { recursive: true });
    const entry = fs.readFileSync(dir + "/src/main.js", "utf8");
    const parent = entry.match(/parent:\s*['"]([\w-]+)/)[1];
    fs.writeFileSync(
      dest + "/index.html",
      html
        .replaceAll("GAME_SLUG", slug)
        .replace("PARENT_ID", parent)
        .replace(
          "GAME_HELP",
          longDescription.replaceAll("&", "&amp;").replaceAll("<", "&lt;"),
        ),
    );
    await build({
      stdin: {
        contents: entry.replace(
          "new Phaser.Game(",
          "window.playforge = new Phaser.Game(",
        ),
        resolveDir: dir + "/src",
      },
      bundle: true,
      minify: true,
      outfile: dest + "/game.js",
      plugins: [
        {
          name: "shared-phaser",
          setup(b) {
            b.onResolve({ filter: /^phaser$/ }, () => ({
              path: "phaser",
              namespace: "global",
            }));
            b.onLoad({ filter: /.*/, namespace: "global" }, () => ({
              contents: "export default window.Phaser;",
            }));
          },
        },
      ],
    });
  }
  console.log(
    "Packaged",
    catalog.filter((g) => g.url.startsWith("/studio/")).length,
    "studio games",
  );
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
