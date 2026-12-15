import { build } from "esbuild";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
const [art, out] = process.argv.slice(2);
const base = fileURLToPath(new URL(".", import.meta.url));
const bundle = await build({
  absWorkingDir: base,
  entryPoints: ["game.js"],
  bundle: true,
  minify: true,
  write: false,
  loader: { ".glb": "binary", ".webp": "dataurl" },
});

const template = fs.readFileSync(base + "index.html", "utf8");
const code = bundle.outputFiles[0].text;
if (art && out) {
  fs.writeFileSync(
    out,
    template
      .replace(
        "url(ART)",
        "url(data:image/png;base64," +
          fs.readFileSync(art).toString("base64") +
          ")",
      )
      .replace("CODE", () => code.replaceAll("</script", "<\\/script")),
  );
} else {
  const dest = base + "../../public/iron-caravan/";
  fs.mkdirSync(dest, { recursive: true });
  const { default: sharp } = await import("sharp");
  const image = sharp(base + "opening.png");
  await image
    .clone()
    .resize(800)
    .webp({ quality: 85 })
    .toFile(dest + "cover.webp");
  await image.webp({ quality: 94 }).toFile(dest + "opening.webp");
  fs.writeFileSync(
    dest + "index.html",
    template
      .replace("url(ART)", "url(opening.webp)")
      .replace("<script>CODE</script>", '<script src="game.js"></script>'),
  );
  fs.writeFileSync(dest + "game.js", code);
  fs.copyFileSync(
    base + "../../node_modules/three/LICENSE",
    dest + "THREE-LICENSE.txt",
  );
}
