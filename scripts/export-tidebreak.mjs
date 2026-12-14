import { readFileSync, writeFileSync } from "node:fs";
import "./build-tidebreak.mjs";
const html = readFileSync("public/tidebreak/index.html", "utf8")
  .replace(
    /<link rel="stylesheet" href="style.css"\s*\/?\s*>/,
    () =>
      "<style>" +
      readFileSync("public/tidebreak/style.css", "utf8") +
      "</style>",
  )
  .replace(
    '<script type="module" src="game.js"></script>',
    () =>
      '<script type="module">' +
      readFileSync("public/tidebreak/game.js", "utf8").replaceAll(
        "</script",
        "<\\/script",
      ) +
      "</script>",
  );
writeFileSync(
  "Tidebreak.html",
  html +
    "\n<!-- Three.js license\n" +
    readFileSync("public/tidebreak/THREE-LICENSE.txt", "utf8") +
    "\n-->",
);
console.log(
  "Wrote standalone Tidebreak.html (original geometry, audio and Three.js included).",
);
