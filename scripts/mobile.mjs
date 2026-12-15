import fs from "node:fs";
import { execFileSync } from "node:child_process";
const dest = "mobile-dist";
fs.rmSync(dest, { force: true, recursive: true });
const cap = (...args) =>
  execFileSync(
    process.execPath,
    ["node_modules/@capacitor/cli/bin/capacitor", ...args],
    { stdio: "inherit" },
  );
if (!fs.existsSync("android")) cap("add", "android");
if (!fs.existsSync("ios")) cap("add", "ios", "--packagemanager", "SPM");
fs.cpSync("mobile", dest, { recursive: true });
for (const folder of ["arcade", "studio", "covers", "ember", "tidebreak", "iron-caravan"])
  fs.cpSync("public/" + folder, dest + "/" + folder, { recursive: true });
const catalog = ["studio", "games"].flatMap((file) =>
  JSON.parse(fs.readFileSync("catalog/" + file + ".json", "utf8")),
);
for (const game of catalog) {
  for (const file of [game.thumbnail, game.url.split("#")[0]]) {
    if (!fs.existsSync(dest + file)) throw Error("Missing local file " + file);
  }
}
fs.writeFileSync(dest + "/games.json", JSON.stringify(catalog));
cap("sync");

function updateVersion(file, pattern, replacement) {
  const source = fs.readFileSync(file, "utf8");
  fs.writeFileSync(file, source.replace(pattern, replacement));
}
updateVersion(
  "android/app/build.gradle",
  /versionName "[^"]+"/g,
  'versionName "2.2.0"',
);
updateVersion(
  "ios/App/App.xcodeproj/project.pbxproj",
  /MARKETING_VERSION = [\d.]+;/g,
  "MARKETING_VERSION = 2.2.0;",
);

// Match the installed icon to the hub's controller mark.
const { default: sharp } = await import("sharp");
const { createElement } = await import("react");
const { renderToStaticMarkup } = await import("react-dom/server");
const { Gamepad2 } = await import("lucide-react");
async function icon(path, size, scale = 0.74) {
  const svg = renderToStaticMarkup(
    createElement(Gamepad2, {
      size: Math.round(size * scale),
      color: "#b69bff",
      strokeWidth: 2.4,
    }),
  );
  await sharp({
    create: { width: size, height: size, channels: 3, background: "#160f2e" },
  })
    .composite([{ input: Buffer.from(svg), gravity: "centre" }])
    .removeAlpha()
    .png()
    .toFile(path);
}
await icon(
  "ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png",
  1024,
);
for (const [density, size] of Object.entries({
  mdpi: 48,
  hdpi: 72,
  xhdpi: 96,
  xxhdpi: 144,
  xxxhdpi: 192,
})) {
  const base = "android/app/src/main/res/mipmap-" + density + "/ic_launcher";
  await icon(base + ".png", size);
  await icon(base + "_round.png", size);
  await icon(base + "_foreground.png", Math.round(size * 2.25), 0.5);
}

updateVersion("android/app/build.gradle", /versionCode \d+/g, "versionCode 22");
updateVersion(
  "ios/App/App.xcodeproj/project.pbxproj",
  /CURRENT_PROJECT_VERSION = \d+;/g,
  "CURRENT_PROJECT_VERSION = 22;",
);
