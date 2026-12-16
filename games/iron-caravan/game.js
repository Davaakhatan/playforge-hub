import wardrobeURL from "./wardrobe.webp";
import atlasURL from "./mira-atlas.webp";
import { inspection } from "./inspection.mjs";
import { prologue } from "./prologue.mjs";
import { soundscape } from "./sound.mjs";
import { carriages } from "./carriages.mjs";
import { atmosphere } from "./atmosphere.mjs";
import { finish } from "./finish.mjs";
import { createMira } from "./mira.mjs";
import { locomotive } from "./locomotive.mjs";
import { valley } from "./valley.mjs";
import { sleepingCar } from "./berth.mjs";
import { initial, signalBoard } from "./signal.mjs";
const turns = initial.slice();
let route = "";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import train from "./wayfarer.glb";
const $ = (id) => document.getElementById(id),
  V = T.Vector3,
  pi = Math.PI;
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(48, 1, 0.04, 320),
  renderer = new T.WebGLRenderer({ antialias: true });
document.body.prepend(renderer.domElement);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
function resize() {
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.setSize(innerWidth, innerHeight);
}
onresize = resize;
resize();
scene.fog = new T.FogExp2(0xdca597, 0.016);
const sun = new T.DirectionalLight(0xffd59c, 4.25);
sun.position.set(-37, 13, -8);
sun.target.position.set(-10, 0, 0);
Object.assign(sun.shadow.camera, {
  left: -22,
  right: 22,
  top: 16,
  bottom: -16,
  near: 0.2,
  far: 80,
});
sun.shadow.mapSize.set(1536, 1536);
sun.shadow.normalBias = 0.048;
sun.shadow.bias = -0.00045;
sun.castShadow = true;
scene.add(sun, sun.target, new T.HemisphereLight(0xc7d9ff, 0xb88066, 1.31));
const cube = new T.BoxGeometry(),
  round = new RoundedBoxGeometry(1, 1, 1, 2, 0.12),
  ball = new T.SphereGeometry(1, 24, 16),
  pole = new T.CylinderGeometry(1, 1, 1, 16),
  batches = new Map();
const metal = 0x37343a,
  gold = 0xb67639,
  oak = 0x854929,
  lit = 0xffcc76,
  red = 0x973c29;
function part(g, c, x, y, z, w, h, d, parent, rz = 0, rx = 0) {
  let m = new T.Object3D();
  if (parent) {
    m = new T.Mesh(
      g,
      new T.MeshStandardMaterial({ color: c, roughness: 0.73 }),
    );
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
  }
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  m.rotation.set(rx, 0, rz);
  if (!parent) {
    let k = g.uuid + c;
    if (!batches.has(k)) batches.set(k, { g, c, ms: [] });
    m.updateMatrix();
    batches.get(k).ms.push(m.matrix);
  }
  return m;
}
const box = (x, y, z, w, h, d, c, ...a) =>
    part(cube, c, x, y, z, w, h, d, ...a),
  rod = (x, y, z, r, h, c) => part(pole, c, x, y, z, r, h, r);
let seed = 53;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
const updateValley = valley(scene, rand, box, rod);
for (let s of [-1, 1]) box(-10, 0.08, s, 102, 0.13, 0.15, metal);
for (let x = -60; x < 40; x += 0.64) box(x, 0, 0, 0.26, 0.1, 3.1, oak);
function sign(text, x, y, z, w, h) {
  let a = document.createElement("canvas");
  a.width = 768;
  a.height = 128;
  let ctx = a.getContext("2d");
  ctx.fillStyle = "#ffdfa1";
  ctx.font = "bold 88px Georgia";
  ctx.textAlign = "center";
  ctx.fillText(text, 384, 96);
  let map = new T.CanvasTexture(a);
  map.colorSpace = T.SRGBColorSpace;
  let mesh = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true }),
  );
  mesh.position.set(x, y, z);
  scene.add(mesh);
}
sign("WAYFARER", 1.35, 2.91, 1.19, 1.85, 0.42);
for (let i = 0; i < 5; i++) {
  let x = -8 - i * 8;
  box(x, 1.1, 0, 7.9, 0.4, 3.8, metal);
  for (let dx of [-2.8, -1.5, 1.5, 2.8])
    for (let r of [0.61, 0.44, 0.16])
      part(
        pole,
        r === 0.44 ? metal : r === 0.16 ? gold : 0x211d1d,
        x + dx,
        0.62,
        1.83 - r * 0.25,
        r,
        0.2,
        r,
        null,
        0,
        pi / 2,
      );
  box(x, 2.63, -1.6, 7.8, 2.8, 0.2, oak);
  for (let j = -3; j <= 3; j++) {
    box(x + j, 2.85, -1.46, 0.84, 1.52, 0.07, metal);
    for (const dx of [-0.184, 0.184])
      for (const dy of [-0.46, 0, 0.46])
        box(x + j + dx, 2.85 + dy, -1.41, 0.33, 0.416, 0.036, lit);
    if (i === 0 && Math.abs(j) < 2) continue;
    box(x + j, 2.87, 1.67, 0.085, 3.25, 0.1, gold);
    if (i !== 2) box(x + j, 2, 1.58, 0.99, 1.4, 0.12, i === 1 ? 0xe6cfa9 : oak);
  }
  for (let z of [-1.65, 1.65]) box(x, 4.1, z, 7.95, 0.16, 0.16, gold);
  if (i === 1) {
    box(x, 3.4, 1.8, 1.2, 1.26, 0.1, 0xffeac4);
    for (let s of [0, 1])
      box(x, 3.4, 1.87, s ? 0.85 : 0.26, s ? 0.26 : 0.85, 0.03, red);
  } else
    sign(
      ["WORKSHOP", "", "NURSERY", "QUARTERS", "OBSERVATORY"][i],
      x,
      i === 0 ? 4.1 : 2.1,
      1.82,
      3.6,
      0.56,
    );
}

function deck(x, y, z, w, d) {
  for (let j = 0; j < w * 4; j++)
    box(
      x - w / 2 + j * 0.25 + 0.125,
      y - 0.1,
      z,
      0.243,
      0.2,
      d,
      j % 3 ? 0x925638 : 0x73412c,
    );
  for (let s of [-1, 1]) {
    box(x, y - 0.25, z + (s * d) / 2, w, 0.35, 0.13, metal);
    for (let j = -w / 2; j <= w / 2; j += 2) {
      const Z = z + (s * d) / 2,
        base = -0.55 - 0.044 * Math.max(0, Z - 9) ** 2;
      rod(x + j, (base + y) / 2, Z, 0.11, y - base, metal);
      rod(x + j, base + 0.35, Z, 0.25, 0.94, 0x644636);
      if (y > 2 && j < w / 2)
        for (let sign of [-1, 1])
          box(x + j + 1, 1.84, Z, 3.51, 0.102, 0.096, metal, null, sign * 0.96);
    }
  }
}
deck(-16, 1.3, 3.6, 44, 3.5);
deck(9, 4, 13, 8, 6);
for (let [x, y, z, w] of [
  [9, 4, 10, 8],
  [-16, 1.3, 5.3, 44],
]) {
  for (let j = -w / 2; j <= w / 2; j += 2) {
    if (y === 4 && j === 0) continue;
    rod(x + j, y + 0.5, z, 0.045, 1, metal);
    for (let h of [0.09, 0.48, 0.96]) rod(x + j, y + h, z, 0.071, 0.084, gold);
  }
  // Leave an open boarding bay in front of the grapple point.
  if (y === 4) {
    for (const x of [6, 12])
      for (const dy of [0.48, 1]) box(x, y + dy, z, 2, 0.068, 0.068, metal);
    continue;
  }
  for (let dy of [0.48, 1])
    box(
      x,
      y + dy,
      z,
      w,
      dy === 1 ? 0.093 : 0.044,
      dy === 1 ? 0.093 : 0.044,
      metal,
    );
}
for (let i = 0; i < 5; i++) {
  let x = -8 - i * 8;
  for (let j = -3.5; j <= 3.5; j++) {
    if (i === 0 && Math.abs(j) < 1) continue;
    box(x + j, 2.75, 1.73, 0.077, 3.04, 0.09, metal);
    for (let y of [1.45, 2.55, 4.05])
      box(x + j, y, 1.79, 0.115, 0.09, 0.05, gold);
  }
  for (let y of [1.39, 2.57, 4.04])
    if (i !== 0 || y !== 2.57) box(x, y, 1.73, 7.95, 0.07, 0.09, metal);
  for (let j = -3; j < 4; j++) {
    if (i === 0 && Math.abs(j) < 2) continue;
    box(x + j, 3.43, 1.63, 0.94, 0.055, 0.065, oak);
    if (i !== 2)
      for (let k = 0; k < 6; k++)
        box(x + j - 0.46 + k * 0.16, 1.97, 1.65, 0.016, 1.11, 0.02, 0x492c21);
  }
}
carriages(scene, box, rod);
for (let { g, c, ms } of batches.values()) {
  let mat = new T.MeshStandardMaterial({
    color: c,
    roughness: 0.78,
    emissive: c === lit ? 0xff9022 : 0,
  });
  let mesh = new T.Mesh(
    mergeGeometries(ms.map((m) => g.clone().applyMatrix4(m))),
    mat,
  );
  mesh.receiveShadow = true;
  mesh.castShadow = ms.length < 1000;
  mat.userData.surface = c === 0x925638 || c === 0x73412c ? 2 : 1;
  scene.add(mesh);
}
const group = (parent, x, y, z) => {
  let m = new T.Group();
  parent.add(m);
  m.position.set(x, y, z);
  return m;
};
const atlas = new T.Texture();
atlas.colorSpace = T.SRGBColorSpace;
const wardrobe = new T.Texture();
wardrobe.colorSpace = T.SRGBColorSpace;
const { root: mira, pose, hook } = createMira(scene, atlas, wardrobe);
function cloth(p, c, x, y, z, w, h, d, angle = 0) {
  return part(round, c, x, y, z, w, h, d, p, angle);
}
function oval(p, c, x, y, z, w, h, d, angle = 0) {
  return part(ball, c, x, y, z, w, h, d, p, angle);
}
const { room, hatch } = sleepingCar();
const inside = new T.Scene();
inside.background = new T.Color(0x15101a);
inside.add(room);
function enter() {
  step = 9;
  walking = false;
  inside.add(mira, marker);
  p.set(-4, 0.1, 0.61);
  yaw = 0;
  mira.rotation.y = -1.57;
}
function returnOutside() {
  step = 12;
  scene.add(mira, marker);
  p.set(-32, 1.3, 3.6);
  reset();
}
function knock(pattern = "") {
  if (pattern === "...--") {
    step = 11;
    say(
      "BERTH 24  /  THE OTHER SIDE",
      "A boy pushes a ledger through the gap. “Don’t put my name on the list. They count the passengers when the train comes in. If there’s one too many, they take one off.”",
      [
        [
          "Read the last entry",
          () =>
            say(
              "GLASS DUNES  /  RETURN FREIGHT",
              route === "archive"
                ? "A page of borrowed names. You find yours in a child’s cramped handwriting. Bram points to the first line. His own name, in the same hand."
                : "A map of thirty-six buried cisterns. Jun follows the pencilled line from the last tank to a small square. “That’s our kitchen. We were standing on it.”",
              [
                [
                  "Make room for him",
                  () =>
                    say(
                      "THE TWENTY-FOURTH PASSENGER",
                      "You write your own name on the crew roster and give the boy your seat. “What should I put on the ticket?” For the first time since you heard the bell, the line is quiet. “My name,” he says. “It’s Olin.”",
                      [["Return to the platform", returnOutside]],
                    ),
                ],
              ],
            ),
        ],
      ],
    );
    return;
  }
  const wrong = pattern.length === 5;
  const base = wrong ? "" : pattern;
  say(
    "HATCH  /  ANSWER THE KNOCK",
    wrong
      ? "Only the wheels answer. Try the sequence from the desk again."
      : "Three short, then two long.  " +
          (pattern.replaceAll(".", "●").replaceAll("-", "━") || "○ ○ ○ ○ ○"),
    [
      [
        "Short",
        () => {
          audio.cue("short");
          knock(base + ".");
        },
      ],
      [
        "Long",
        () => {
          audio.cue("long");
          knock(base + "-");
        },
      ],
      ["Clear", () => knock()],
      ["Step away", () => {}],
    ],
  );
}
const task = $("task"),
  action = $("action"),
  dialog = $("dialog"),
  hud = $("hud"),
  opening = $("opening");
const audio = soundscape($("sound"));

dialog.addEventListener(
  "click",
  (e) => {
    if (e.target.closest("#tiles button")) audio.cue("relay");
  },
  true,
);
let walking = false,
  yaw = 0.91,
  pitch = 0.19,
  dist = 2.57,
  step = 0,
  fly = 0,
  started = false,
  choice = "",
  keys = {},
  dx = 0,
  dy = 0;
const p = mira.position;
function reset() {
  yaw = step ? 0.85 : 0.91;
  pitch = 0.19;
  dist = step ? 3.1 : 2.57;
}
function say(name, line, options) {
  walking = false;
  velocity.set(0, 0);
  keys = {};
  dx = dy = 0;
  hud.hidden = true;
  dialog.hidden = false;
  dialog.replaceChildren();
  let label = document.createElement("small"),
    para = document.createElement("p");
  label.textContent = name;
  para.textContent = line;
  dialog.append(label, para);
  for (let [text, fn] of options) {
    let b = document.createElement("button");
    b.textContent = text;
    b.onclick = () => {
      dialog.hidden = true;
      hud.hidden = false;
      fn();
    };
    dialog.append(b);
  }
}
const goals = [
  "Reach the Wayfarer",
  "Find Bram at the workshop",
  "Speak to Kora at the infirmary",
  "Check Jun’s nursery",
  "Return to the workshop",
  "Read the departure log",
  "Decode ticket 24 • Observation car",
  "Answer the signal • Quarters",
  "Enter the sleeping car",
  "Search the writing desk",
  "Answer the floor hatch",
  "Talk to Olin",
  "Return to Berth 24",
];
const stops = [9, -8, -16, -24, -8, 0, -36, -32, -32, 0, 2.85, 2.85, -32];
const marker = new T.Mesh(
  new T.OctahedronGeometry(0.17),
  new T.MeshBasicMaterial({ color: 0xffdd73 }),
);
scene.add(marker);
const bell = new T.Group();
bell.position.set(-7.62, 3.83, 1.72);
const bronze = new T.MeshStandardMaterial({
  color: 0xe2a34a,
  side: T.DoubleSide,
});
const bellBody = new T.Mesh(
  new T.LatheGeometry(
    [
      [0.175, -0.31],
      [0.182, -0.29],
      [0.157, -0.274],
      [0.123, -0.21],
      [0.103, -0.096],
      [0.08, -0.064],
      [0.028, -0.053],
      [0.023, 0],
    ].map(([x, y]) => new T.Vector2(x, y)),
    32,
  ),
  bronze,
);
const clapper = new T.Mesh(new T.SphereGeometry(0.046, 16, 10), bronze);
clapper.position.y = -0.307;
bell.add(bellBody, clapper);
scene.add(bell);
const intro = prologue(cam, $("intro"), hud, marker, audio, bell);
const cable = new T.Mesh(
  new T.CylinderGeometry(0.018, 0.018, 1),
  new T.MeshStandardMaterial({ color: metal }),
);
scene.add(cable);
const anchor = new V(-6, 4.5, 1.84);
const water = new T.Mesh(
  new T.CylinderGeometry(0.05, 0.05, 1.2),
  new T.MeshBasicMaterial({ color: 0x7aede2 }),
);
water.visible = false;
scene.add(water);
function decide(med) {
  audio.cue("valve");
  choice = med ? "ward" : "seeds";
  water.visible = true;
  water.position.set(med ? -16 : -24, 2.2, 2);
  step++;
  say(
    med ? "KORA  /  INFIRMARY" : "JUN  /  NURSERY",
    med
      ? "“He’s under. I can save the hand.” Across the carriage, Jun folds the first tray of wilted seedlings into yesterday’s paper. She writes the name of every variety on the outside."
      : "“The roots are drinking.” You hear Bram counting rivets through the wall as Kora sets his arm awake. He gets to eighty-three before he starts again.",
    [["Walk to the engine", reset]],
  );
}
function interact() {
  if (intro.active || !started || fly || !dialog.hidden) return;
  if (step && Math.abs(p.x - stops[step]) > 1.65) {
    reset();
    walking = !walking;
    yaw = p.x > stops[step] ? 1.32 : -1.32;
    return;
  }
  switch (step) {
    case 0:
      launch.copy(p);
      audio.cue("grapple");
      fly = 0.001;
      break;
    case 1:
      say(
        "BRAM IVES  /  WORKSHOP",
        "“Count the tickets, Mira.” Your old teacher has tied his sleeve shut with signal wire. Twenty-three passengers. Twenty-four tickets. The last one is punched with your mother’s tools. She died nine years ago.",
        [
          [
            "Ask about his arm",
            () =>
              say(
                "BRAM",
                "“Got it caught shutting the intake. One pressure charge left. Kora wants it for the theatre. Jun wants it for the roots. Hear them both before you touch that valve.”",
                [["Find Kora", () => step++]],
              ),
          ],
        ],
      );
      break;
    case 2:
      say(
        "KORA METT  /  INFIRMARY",
        "“I can set the bones without pressure. I can’t run the surgical pump. He taught you how to mend a watch, didn’t he? Ask him which hand holds the spring.”",
        [["Visit the nursery", () => step++]],
      );
      break;
    case 3:
      say(
        "JUN SATO  /  NURSERY",
        "“Thirty-six families planted these before they gave us their seats. Salt barley. It grows where the wells have turned.” Jun hands you a fistful of damp roots. “I already asked Bram. He said to lie to you and say we had time.”",
        [["Return to the valve", () => step++]],
      );
      reset();
      yaw = -1.25;
      break;
    case 4:
      say(
        "ONE CHARGE  /  CHOOSE A LINE",
        "Bram used to steady your hand by resting his little finger against yours. You feel him do it now.",
        [
          ["Run the surgical pump", () => decide(true)],
          ["Keep the barley alive", () => decide(false)],
        ],
      );
      break;
    case 5:
      say(
        "LAST DEPARTURE  /  TICKET 24",
        choice === "ward"
          ? "With two fingers newly stitched, Bram slips the ticket into the reader. The nursery goes dark. A recording clicks on."
          : "Jun brings a splint made from a seed tray. You feed the ticket into the reader for Bram. A recording clicks on.",
        [
          [
            "Listen",
            () =>
              say(
                "ELIA SABLE  /  RECORDED NINE YEARS AGO",
                "“Mira, if you’re hearing this, they’ve started selling seats on the water trains. Take the service line at Glass Dunes. Follow the empty tankers. I built the meters, love. There was never a drought.”",
                [
                  [
                    "Trace the empty tankers",
                    () => {
                      step = 6;
                      reset();
                    },
                  ],
                ],
              ),
          ],
        ],
      );
      break;
    case 6:
      say("Ticket 24", "", []);
      signalBoard(
        dialog,
        turns,
        choice === "ward",
        () => {
          dialog.hidden = true;
          hud.hidden = false;
        },
        (result) => {
          audio.cue("bell");
          route = result;
          step = 7;
          yaw = -1.32;
          say(
            "INTERCEPT  /  " +
              (route === "archive" ? "PASSENGER ARCHIVE" : "FREIGHT SCALES"),
            route === "archive"
              ? "Every night for nine years, someone has punched your mother’s ticket at the same minute. Tonight there’s a second name on it. Yours. A bell rings in the sleeping car."
              : "An empty tanker weighs twelve tons. This one left the well at forty-eight and arrived at twelve. There are no stops between. A bell rings in the sleeping car.",
            [["Follow the bell", () => {}]],
          );
        },
      );
      break;
    case 7:
      say(
        "QUARTERS  /  BERTH 24",
        "The bell is inside the wall. You pry off the grille. Behind it, a little girl on a copper telephone is whispering numbers. “Twenty-one, twenty-two, twenty-three … Are you the one who’s missing?”",
        [
          [
            route === "archive"
              ? "“Who’s using my name?”"
              : "“Where does the water go?”",
            () => {
              say(
                "SENN  /  SERVICE LINE",
                route === "archive"
                  ? "“I am. Your mum said the inspectors never count you if you’re already on the train.” Paper rustles. “I can give it back. Can I keep it until my brother gets through?”"
                  : "“Under the tracks. We have to turn the wheels until the gauge says empty. My brother missed a turn yesterday. They put him on the next train.” She takes a breath. “Is he with you?”",
                [
                  [
                    "Check the passenger list",
                    () => {
                      step = 8;
                      logbook();
                    },
                  ],
                ],
              );
            },
          ],
        ],
      );
      break;
    case 8:
    case 12:
      enter();
      break;
    case 9:
      say(
        "A NOTE UNDER THE INKWELL",
        "Three short, two long. The same pattern your mother used to tap on the table when you were too small to reach the latch. Underneath, in pencil, someone has written “I’m still here.”",
        [["Find the hatch", () => (step = 10)]],
      );
      break;
    case 10:
    case 11:
      knock(step === 11 ? "...--" : "");
      break;
  }
}
function logbook() {
  say(
    "QUARTERS  /  NIGHT WATCH",
    (choice === "ward"
      ? "Bram holds the lamp steady while you read."
      : "Jun sets the tray down and holds the lamp for you.") +
      " Twenty-three names. No brother. Then a knock comes from beneath the floor. Three short. Two long. The girl on the telephone knocks back.",
    [
      ["Enter the sleeping car", enter],
      ["Replay from the junction", () => location.reload()],
    ],
  );
}

action.onclick = interact;
onkeydown = (e) => {
  if (!started) return;
  if (intro.active) {
    if (e.code === "Escape") intro.stop();
    return;
  }
  if (e.code === "KeyM" && !e.repeat) {
    $("sound").click();
    return;
  }
  if (!dialog.hidden) return;
  keys[e.code] = true;
  if (!e.repeat && e.code === "KeyE") interact();
  if (e.code === "KeyR") reset();
};
onkeyup = (e) => (keys[e.code] = false);
onblur = () => {
  walking = false;
  velocity.set(0, 0);
  keys = {};
  dx = dy = 0;
};
const pad = $("pad");
function move(e) {
  let b = pad.getBoundingClientRect(),
    x = e.clientX - b.left - 56,
    y = e.clientY - b.top - 56,
    r = Math.max(37, Math.hypot(x, y));
  dx = x / r;
  dy = y / r;
  $("stick").style.transform = "translate(" + dx * 34 + "px," + dy * 34 + "px)";
}
pad.onpointerdown = (e) => {
  pad.setPointerCapture(e.pointerId);
  move(e);
};
pad.onpointermove = (e) => {
  if (pad.hasPointerCapture(e.pointerId)) move(e);
};
pad.onlostpointercapture = () => {
  dx = dy = 0;
  $("stick").style.transform = "";
};
const canvas = renderer.domElement;
canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
canvas.onpointermove = (e) => {
  if (!intro.active && canvas.hasPointerCapture(e.pointerId)) {
    yaw -= e.movementX * 0.006;
    pitch = T.MathUtils.clamp(pitch + e.movementY * 0.005, -0.06, 0.85);
  }
};
canvas.onwheel = (e) =>
  (dist = T.MathUtils.clamp(dist + e.deltaY * 0.003, 2, 7));
const lighting = atmosphere(scene, inside, mira);
const launch = new V(),
  velocity = new T.Vector2();
let last = 0;
function frame(t) {
  let dt = Math.min((t - last) / 1000, 0.16);
  last = t;
  const indoor = step >= 9 && step <= 11;
  if (indoor) yaw = 0;
  let x =
      dx +
      Number(!!(keys.KeyD || keys.ArrowRight)) -
      Number(!!(keys.KeyA || keys.ArrowLeft)),
    z =
      dy +
      Number(!!(keys.KeyS || keys.ArrowDown)) -
      Number(!!(keys.KeyW || keys.ArrowUp));
  if (x || z || Math.abs(stops[step] - p.x) < 0.35) walking = false;
  if (walking) {
    let dir = Math.sign(stops[step] - p.x);
    x = dir * Math.cos(yaw);
    z = dir * Math.sin(yaw);
  }
  let speed = Math.min(1, Math.hypot(x, z));
  if (fly || !dialog.hidden) {
    velocity.set(0, 0);
    speed = 0;
  } else {
    const scale = speed / Math.max(Math.hypot(x, z), 0.0001);
    const targetX = (x * Math.cos(yaw) + z * Math.sin(yaw)) * scale;
    const targetZ = (z * Math.cos(yaw) - x * Math.sin(yaw)) * scale;
    const drag = speed ? 14 : 22;
    velocity.x = T.MathUtils.damp(velocity.x, targetX, drag, dt);
    velocity.y = T.MathUtils.damp(velocity.y, targetZ, drag, dt);
    speed = velocity.length();
    if (speed < 0.01) speed = 0;
  }
  if (fly) {
    fly = Math.min(1, fly + dt * 0.52);
    let f = fly * fly * (3 - 2 * fly);
    p.set(
      launch.x + (-6 - launch.x) * f,
      4 - 2.7 * f + 3 * Math.sin(f * pi),
      launch.z + (3.6 - launch.z) * f,
    );
    if (fly === 1) {
      audio.cue("land");
      step = 1;

      fly = 0;
      reset();
    }
  } else if (speed && dialog.hidden) {
    const ox = p.x,
      oz = p.z;
    let a = Math.atan2(-velocity.x, -velocity.y);
    p.x = T.MathUtils.clamp(
      p.x - Math.sin(a) * dt * 5 * speed,
      indoor ? -4.85 : step ? -37.6 : 5.4,
      indoor ? 4.85 : step ? 5.6 : 12.6,
    );
    p.z = T.MathUtils.clamp(
      p.z - Math.cos(a) * dt * 5 * speed,
      indoor ? -0.14 : step ? 2.35 : 10.55,
      indoor ? 1.96 : step ? 4.89 : 15.6,
    );
    speed = Math.min(
      1,
      Math.hypot(p.x - ox, p.z - oz) / Math.max(0.0001, dt * 5),
    );
    mira.rotation.y +=
      Math.atan2(Math.sin(a - mira.rotation.y), Math.cos(a - mira.rotation.y)) *
      (1 - Math.exp(-18 * dt));
  } else speed = 0;
  pose(t * 0.001, dt, speed, fly, !step);
  cable.visible = !step;
  const hand = hook.getWorldPosition(new V());
  cable.position.lerpVectors(hand, anchor, 0.5);
  cable.scale.y = hand.distanceTo(anchor);
  cable.quaternion.setFromUnitVectors(
    new V(0, 1, 0),
    anchor.clone().sub(hand).normalize(),
  );
  marker.position.set(
    step ? stops[step] : -6,
    (step ? 3.3 : 4.6) + 0.09 * Math.sin(t * 0.003),
    step ? 2.2 : 1.84,
  );
  if (step >= 6) {
    const fade = Math.min(1, dt * 0.8);
    sun.intensity += (0.46 - sun.intensity) * fade;
    rim.intensity += (0.32 - rim.intensity) * fade;
    scene.fog.color.lerp(night, fade);
    for (const beacon of beacons)
      beacon.material.emissive.setHex(step === 6 ? 0xe48024 : 0x24ccbd);
  }
  marker.rotation.y = t * 0.002;
  let diff = stops[step] - p.x,
    near = Math.abs(diff) < 1.65;
  task.textContent =
    goals[step] +
    (near || !step
      ? ""
      : (diff < 0 ? " · West " : " · East ") +
        Math.ceil(Math.abs(diff)) +
        " m");
  action.hidden = !!fly;
  action.textContent = step
    ? near
      ? "Interact"
      : walking
        ? "Stop"
        : "Walk to objective"
    : "Grapple";
  if (indoor)
    task.textContent = goals[step] + (near ? "" : diff < 0 ? " ←" : " →");
  let d = dist * (cam.aspect < 1 ? 1.4 : 1),
    target = p.clone().add(new V(0, step ? 1.14 : 1.48, 0));
  if (!step)
    target.add(
      new V(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(0.68 * (1 - fly)),
    );
  if (step && Math.cos(yaw) < 0) d = Math.min(d, (p.z - 1.91) / -Math.cos(yaw));
  cam.position
    .copy(target)
    .add(new V(Math.sin(yaw) * d, Math.sin(pitch) * d, Math.cos(yaw) * d));
  cam.lookAt(target);
  mira.visible = d > 1.12;
  if (indoor) {
    const center = T.MathUtils.clamp(p.x * 0.7, -2.9, 2.9);
    const zoom = cam.aspect < 1 ? 7.7 : 5.5;
    cam.position.set(center, 3.22, zoom);
    cam.lookAt(center, 1.18, 0);
    marker.position.set(
      stops[step],
      step === 9 ? 1.75 : 0.46,
      step === 9 ? -1.32 : 0.7,
    );
    hatch.rotation.x +=
      (step === 11 ? -1.4 - hatch.rotation.x : -hatch.rotation.x) *
      Math.min(dt * 6, 1);
    mira.visible = true;
  }
  if (!indoor) {
    // Move parallel to the rails, keeping the same angle of sunlight.
    sun.target.position.x = Math.min(-10, p.x + 4);
    sun.position.x = sun.target.position.x - 27;
  }
  intro.frame(dt);
  audio.update(dt, p.x, speed, indoor, fly);
  updateValley(cam, step >= 6, dt);
  lighting(dt, indoor, step, fly);
  renderer.render(indoor ? inside : scene, cam);
  requestAnimationFrame(frame);
}
const night = new T.Color(0x77658a);
const beacons = [];
for (const x of [-36, -32, -24, -16, -8, 0]) {
  const lamp = group(scene, x, 3.72, 1.94);
  cloth(lamp, metal, 0, 0.28, -0.09, 0.09, 0.08, 0.51);
  cloth(lamp, gold, 0, 0.17, 0, 0.27, 0.09, 0.27);
  const bulb = oval(lamp, lit, 0, 0, 0, 0.094, 0.16, 0.094);
  bulb.material.emissive.setHex(0xffad50);
  beacons.push(bulb);
  cloth(lamp, metal, 0, -0.17, 0, 0.22, 0.05, 0.22);
  for (const side of [-1, 1])
    cloth(lamp, metal, side * 0.096, 0, 0, 0.023, 0.34, 0.024);
}
const rim = new T.DirectionalLight(0xffe3bd, 0.85);
rim.position.set(8, 5, 6);
scene.add(rim);
new GLTFLoader().parse(
  train.buffer.slice(train.byteOffset, train.byteOffset + train.byteLength),
  "",
  async (g) => {
    g.scene.traverse((m) => {
      if (m.isMesh) {
        m.castShadow = m.receiveShadow = true;
        if (m.material.color.r > 0.96) m.material.emissive.setHex(0xff9c35);
      }
    });
    scene.add(g.scene);
    locomotive(scene);
    try {
      const loader = new T.ImageLoader();
      const [image, costume] = await Promise.all([
        loader.loadAsync(atlasURL),
        loader.loadAsync(wardrobeURL),
      ]);
      wardrobe.image = costume;
      wardrobe.needsUpdate = true;
      atlas.image = image;
      atlas.needsUpdate = true;
      await finish(renderer, scene, inside);
    } catch (e) {
      console.error(e);
      $("start").textContent = "Materials failed to load";
      return;
    }
    $("start").disabled = false;
    $("start").textContent = "Begin  •  Last Departure";
    inspection({
      renderer,
      root: mira,
      pose,
      open: $("inspect"),
      menu: opening,
      overlay: $("studio"),
    });
    $("inspect").disabled = false;
    $("watch").disabled = false;
    $("watch").onclick = () => {
      $("start").click();
      intro.play();
    };
    $("start").onclick = () => {
      if (started) return;
      $("sound").hidden = false;
      audio.start();
      opening.hidden = true;
      started = true;
      hud.hidden = false;
      mira.rotation.y = 1.14;

      requestAnimationFrame(frame);
    };
  },
  (e) => {
    $("start").textContent = "Engine load failed";
    console.error(e);
  },
);
