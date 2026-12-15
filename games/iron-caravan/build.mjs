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
  loader: { ".glb": "binary" },
});
fs.writeFileSync(
  out,
  fs
    .readFileSync(base + "index.html", "utf8")
    .replace(
      "url(ART)",
      "url(data:image/png;base64," +
        fs.readFileSync(art).toString("base64") +
        ")",
    )
    .replace("CODE", () =>
      bundle.outputFiles[0].text.replaceAll("</script", "<\\/script"),
    ),
);
