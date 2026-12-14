import { build } from "esbuild";
import fs from "node:fs";
await build({
  entryPoints: ["games/tidebreak/main.mjs"],
  outfile: "public/tidebreak/game.js",
  bundle: true,
  format: "esm",
  minify: true,
  target: "es2020",
  legalComments: "eof",
});
fs.copyFileSync(
  "node_modules/three/LICENSE",
  "public/tidebreak/THREE-LICENSE.txt",
);
