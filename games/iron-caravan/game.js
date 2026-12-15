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
scene.fog = new T.FogExp2(0xf1b293, 0.016);
const sun = new T.DirectionalLight(0xffd49c, 3.2);
sun.position.set(-33, 19, 3);
sun.target.position.set(-10, 0, 0);
Object.assign(sun.shadow.camera, {
  left: -22,
  right: 22,
  top: 16,
  bottom: -16,
  near: 0.2,
  far: 80,
});
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.normalBias = 0.025;
sun.castShadow = true;
scene.add(sun, sun.target, new T.HemisphereLight(0xfff4eb, 0xc79289, 1.72));
scene.add(
  new T.Mesh(
    new T.SphereGeometry(230, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 v;
float hash(vec2 p){return fract(sin(dot(p,vec2(41.1,289.7)))*43758.5);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){vec3 d=normalize(v);float r=distance(d,normalize(vec3(-1.,.17,-.38)));vec2 p=d.xz/max(.02,d.y)*1.7;
float n=noise(p)*.5+noise(p*2.)*.25+noise(p*4.)*.125+noise(p*8.)*.06;
vec3 color=mix(vec3(1,.72,.5),vec3(.26,.38,.56),smoothstep(.03,.52,d.y));color=mix(color,vec3(.96,.79,.73),smoothstep(.38,.7,n)*smoothstep(.03,.17,d.y));gl_FragColor=vec4(color+vec3(1.,.61,.21)*(.032/max(.02,r)+.5*(1.-smoothstep(.022,.024,r))),1.);}`,
    }),
  ),
);
const cube = new T.BoxGeometry(),
  round = new RoundedBoxGeometry(1, 1, 1, 2, 0.12),
  ball = new T.SphereGeometry(1, 24, 16),
  pole = new T.CylinderGeometry(1, 1, 1, 16),
  rock = new T.DodecahedronGeometry(),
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
box(0, -0.24, 0, 270, 0.38, 270, 0xbf7850);
for (let i = 0; i < 190; i++) {
  let angle = rand() * 6.28,
    r = 40 + rand() * 70,
    x = r * Math.cos(angle),
    z = r * Math.sin(angle),
    h = 3 + rand() ** 3 * 24;
  for (let j = 0; j < 4; j++)
    part(
      rock,
      [0x984933, 0xb75936, 0xcd7148, 0xe69a64][j],
      x,
      h * j * 0.23,
      z,
      14 - j * 2,
      h * 0.38,
      12 - j * 2,
      null,
      rand() * 0.18,
    );
}
for (let i = 0; i < 1900; i++) {
  let x = rand() * 100 - 58,
    z = rand() * 42 - 20,
    r = rand() ** 3 * 0.66 + 0.035;
  if (Math.abs(z) > 5)
    part(
      rock,
      i % 2 ? 0xa45238 : 0xe29964,
      x,
      0,
      z,
      r,
      r * 0.7,
      r * 0.8,
      null,
      rand(),
    );
}
for (let x = -80; x < 72; x += 6) {
  box(x, 7, -24, 6, 0.4, 1.8, metal);
  box(x, 3.5, -24, 0.4, 7, 0.6, metal);
  for (let s of [-1, 1])
    box(x + s * 1.5, 5, -24, 0.24, 5, 0.4, metal, null, -s * 0.66);
  rod(x, 7.8, -23.2, 0.055, 1.4, metal);
  box(x, 8.4, -23.2, 6, 0.08, 0.08, metal);
}
for (let x of [-25, -19, -13]) {
  rod(x, 9, -37, 2.4, 18, metal);
  for (let y = 3; y < 20; y += 3) rod(x, y, -37, 2.6, 0.25, gold);
  rod(x, 20, -37, 1.2, 5, red);
}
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
sign("WAYFARER", 0.6, 2.76, 1.19, 3, 0.5);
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
    box(x + j, 2.85, -1.46, 0.74, 1.4, 0.05, lit);
    box(x + j, 2.87, 1.67, 0.085, 3.25, 0.1, gold);
    if (i !== 2) box(x + j, 2, 1.58, 0.99, 1.4, 0.12, i === 1 ? 0xe6cfa9 : oak);
    if (i === 2)
      for (let k = 0; k < 28; k++)
        part(
          rock,
          k % 5 ? 0x578039 : 0xadc24c,
          x + j + rand() - 0.5,
          1.4 + rand() * 1.85,
          rand() * 1.4,
          0.19,
          0.28,
          0.15,
          null,
          rand() * 3,
        );
    for (let k = -4; k <= 4; k++) {
      let a = (k * pi) / 10;
      box(
        x + j,
        4.1 + 0.94 * Math.cos(a),
        1.64 * Math.sin(a),
        i === 2 ? 0.085 : 1.01,
        0.13,
        0.56,
        i === 2 ? gold : metal,
        null,
        0,
        a * 0.74,
      );
    }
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
      2.1,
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
    for (let j = -w / 2; j <= w / 2; j += 2)
      rod(x + j, y / 2, z + (s * d) / 2, 0.1, y, metal);
  }
}
deck(-16, 1.3, 3.6, 44, 3.5);
deck(9, 4, 13, 8, 6);
for (let [x, y, z, w] of [
  [9, 4, 10, 8],
  [-16, 1.3, 5.3, 44],
]) {
  for (let j = -w / 2; j <= w / 2; j += 2)
    rod(x + j, y + 0.5, z, 0.045, 1, gold);
  for (let dy of [0.48, 1]) box(x, y + dy, z, w, 0.055, 0.055, metal);
}
for (let x of [0, 13]) rod(x, 6.5, 10, 0.15, 5, metal);
box(6.5, 9, 10, 13.3, 0.32, 0.3, metal);
for (let i = 0; i < 1300; i++) {
  let x = rand() * 48 - 36,
    z = 6 + rand() * 3.6,
    h = rand() * 0.85;
  part(rock, 0x66753b, x, h * 0.5, z, 0.16, h, 0.2, null, rand());
  part(rock, i % 3 ? 0xffd77a : 0x985491, x, h, z, 0.08, 0.1, 0.08);
}
for (let i = 0; i < 5; i++) {
  let x = -8 - i * 8;
  for (let j = -3.5; j <= 3.5; j++) {
    box(x + j, 2.75, 1.73, 0.077, 3.04, 0.09, metal);
    for (let y of [1.45, 2.55, 4.05])
      box(x + j, y, 1.79, 0.115, 0.09, 0.05, gold);
  }
  for (let y of [1.39, 2.57, 4.04]) box(x, y, 1.73, 7.95, 0.07, 0.09, metal);
  for (let j = -3; j < 4; j++) {
    box(x + j, 3.43, 1.63, 0.94, 0.055, 0.065, oak);
    if (i !== 2)
      for (let k = 0; k < 6; k++)
        box(x + j - 0.46 + k * 0.16, 1.97, 1.65, 0.016, 1.11, 0.02, 0x492c21);
  }
}
for (let x of [1, 3, 5, 11]) {
  box(x, 4.25, 10.29, 1.85, 0.5, 0.52, oak);
  for (let i = 0; i < 75; i++) {
    let a = x + rand() * 1.8 - 0.9,
      b = 4.46 + rand() * 0.5,
      c = 10.17 + rand() * 0.34;
    part(
      rock,
      i % 2 ? 0x485425 : 0x748035,
      a,
      b,
      c,
      0.083,
      0.185,
      0.066,
      null,
      rand() * 3,
    );
    if (i % 3 === 0)
      part(
        rock,
        i % 2 ? 0xa262b1 : 0xffbc4a,
        a,
        b + 0.15,
        c,
        0.055,
        0.083,
        0.055,
      );
  }
}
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
  scene.add(mesh);
}
const group = (parent, x, y, z) => {
  let m = new T.Group();
  parent.add(m);
  m.position.set(x, y, z);
  return m;
};
const mira = group(scene, 9, 4, 13),
  body = group(mira, 0, 0.94, 0),
  legs = [],
  arms = [];
const leather = 0x492b20,
  olive = 0x555039,
  hair = 0x241917,
  skin = 0xbb7550;
function cloth(p, c, x, y, z, w, h, d, angle = 0) {
  return part(round, c, x, y, z, w, h, d, p, angle);
}
function oval(p, c, x, y, z, w, h, d, angle = 0) {
  return part(ball, c, x, y, z, w, h, d, p, angle);
}
oval(body, olive, 0, 0.28, 0, 0.228, 0.345, 0.147);
cloth(body, olive, 0, 0.05, 0, 0.41, 0.24, 0.29);
cloth(body, leather, 0, 0.045, 0, 0.438, 0.087, 0.31);
cloth(body, leather, 0.025, 0.326, 0.146, 0.062, 0.61, 0.028, -0.44);
cloth(body, gold, 0.063, 0.417, 0.164, 0.077, 0.06, 0.02, -0.44);
oval(body, skin, 0, 0.76, -0.025, 0.134, 0.181, 0.142);
oval(body, hair, 0, 0.815, 0.02, 0.15, 0.168, 0.152);
for (let i = 0; i < 18; i++)
  oval(
    body,
    i % 2 ? hair : 0x35231b,
    Math.sin(i) * 0.09,
    0.765 + Math.cos(i) * 0.074,
    0.157,
    0.052,
    0.077,
    0.068,
    i,
  );
for (let s of [-1, 1]) {
  oval(body, hair, s * 0.117, 0.798, -0.056, 0.035, 0.125, 0.062, -s * 0.13);
  oval(body, 0x2a1815, s * 0.057, 0.756, -0.155, 0.021, 0.009, 0.008);
  oval(body, skin, s * 0.131, 0.719, 0, 0.022, 0.042, 0.023);
  let l = group(mira, 0.112 * s, 0.94, 0),
    k = group(l, 0, -0.42, 0);
  legs.push([l, k]);
  oval(l, metal, 0, -0.21, 0, 0.112, 0.292, 0.125);
  cloth(k, metal, 0, -0.165, 0, 0.158, 0.43, 0.18);
  cloth(k, leather, 0, -0.32, 0, 0.177, 0.3, 0.214);
  cloth(k, leather, 0, -0.446, -0.048, 0.192, 0.144, 0.31);
  cloth(l, leather, 0, -0.26, 0, 0.22, 0.061, 0.24);
  let a = group(body, 0.219 * s, 0.49, 0),
    el = group(a, 0, -0.295, 0);
  arms.push(a);
  a.rotation.z = 0.155 * s;
  el.rotation.x = 0.37;
  oval(a, olive, 0, -0.12, 0, 0.097, 0.218, 0.108);
  cloth(a, 0x867357, 0, -0.249, 0, 0.182, 0.096, 0.19);
  oval(el, skin, 0, -0.146, 0, 0.066, 0.19, 0.071);
  cloth(el, leather, 0, -0.348, 0, 0.112, 0.163, 0.134);
  if (s === 1) {
    cloth(el, metal, 0, -0.17, 0, 0.177, 0.29, 0.188);
    for (let y of [-0.05, -0.12, -0.27])
      part(pole, gold, 0, y, 0, 0.117, 0.036, 0.117, el);
    cloth(el, 0x30eae0, 0.075, -0.194, 0.069, 0.041, 0.12, 0.044);
  }
  cloth(body, leather, 0.207 * s, -0.026, 0.058, 0.14, 0.167, 0.19);
}
oval(body, red, 0, 0.591, 0, 0.211, 0.082, 0.187);
let scarf = group(body, -0.09, 0.58, 0.15);
cloth(scarf, red, -0.235, -0.085, 0.05, 0.55, 0.124, 0.059, 0.38);

// Leather seams, cuff fasteners and the punched brass railway badge.
for (let i = 0; i < 10; i++) {
  const a = (i * pi) / 5;
  cloth(
    body,
    gold,
    -0.065 + 0.062 * Math.cos(a),
    0.38 + 0.062 * Math.sin(a),
    0.153,
    0.021,
    0.015,
    0.012,
    a,
  );
}
for (let side of [-1, 1]) {
  cloth(
    body,
    gold,
    -0.065 + side * 0.021,
    0.366,
    0.157,
    0.008,
    0.084,
    0.01,
    side * 0.31,
  );
  cloth(
    body,
    leather,
    side * 0.18,
    0.49,
    0.08,
    0.055,
    0.16,
    0.078,
    -side * 0.41,
  );
  cloth(body, leather, side * 0.18, 0.024, 0.132, 0.038, 0.139, 0.03);
  cloth(body, gold, side * 0.181, 0.043, 0.149, 0.017, 0.017, 0.008);
  cloth(
    body,
    olive,
    side * 0.109,
    -0.102,
    0.02,
    0.213,
    0.25,
    0.261,
    side * 0.12,
  );
  for (let y of [-0.28, -0.33])
    cloth(legs[side === 1 ? 1 : 0][1], 0x815237, 0, y, 0, 0.19, 0.029, 0.223);
}
for (let i = 0; i < 8; i++)
  cloth(
    body,
    0xf0bc75,
    -0.078 + i * 0.024,
    0.096 + i * 0.05,
    0.165,
    0.007,
    0.015,
    0.006,
    -0.44,
  );
for (let i = 0; i < 6; i++)
  oval(
    body,
    0x392519,
    -0.077 + i * 0.028,
    0.766,
    0.221,
    0.022,
    0.047,
    0.018,
    i * 0.38,
  );
cloth(body, gold, 0, 0.774, 0.237, 0.202, 0.013, 0.013, 0.22);
cloth(scarf, 0x722228, -0.22, -0.13, 0.018, 0.46, 0.083, 0.04, 0.63);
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
      ["Short", () => knock(base + ".")],
      ["Long", () => knock(base + "-")],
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
let walking = false,
  yaw = 0.91,
  pitch = 0.19,
  dist = 2.57,
  step = 0,
  fly = 0,
  phase = 0,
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
  if (!started || fly || !dialog.hidden) return;
  if (step && Math.abs(p.x - stops[step]) > 1.65) {
    reset();
    walking = !walking;
    yaw = p.x > stops[step] ? 1.32 : -1.32;
    return;
  }
  switch (step) {
    case 0:
      launch.copy(p);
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
  if (!dialog.hidden) return;
  keys[e.code] = true;
  if (!e.repeat && e.code === "KeyE") interact();
  if (e.code === "KeyR") reset();
};
onkeyup = (e) => (keys[e.code] = false);
onblur = () => {
  walking = false;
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
  if (canvas.hasPointerCapture(e.pointerId)) {
    yaw -= e.movementX * 0.006;
    pitch = T.MathUtils.clamp(pitch + e.movementY * 0.005, -0.06, 0.85);
  }
};
canvas.onwheel = (e) =>
  (dist = T.MathUtils.clamp(dist + e.deltaY * 0.003, 2, 7));
const launch = new V();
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
  if (fly) {
    fly = Math.min(1, fly + dt * 0.52);
    let f = fly * fly * (3 - 2 * fly);
    p.set(
      launch.x + (-6 - launch.x) * f,
      4 - 2.7 * f + 3 * Math.sin(f * pi),
      launch.z + (3.6 - launch.z) * f,
    );
    if (fly === 1) {
      step = 1;
      arms[1].rotation.z = 0.155;
      fly = 0;
      reset();
    }
  } else if (speed && dialog.hidden) {
    let a = yaw + Math.atan2(-x, -z);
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
    mira.rotation.y = a;
    phase += dt * 11 * speed;
  } else speed = 0;
  for (let i = 0; i < 2; i++) {
    let swing = Math.sin(phase + i * pi) * speed;
    legs[i][0].rotation.x = fly ? 0.56 * i : swing * 0.59;
    legs[i][1].rotation.x =
      -Math.max(0, -Math.cos(phase + i * pi)) * speed * 0.72;
    arms[i].rotation.x = fly && i ? 1.78 : -swing * 0.47;
  }
  scarf.rotation.y = 0.3 + 0.19 * Math.sin(t * 0.005);
  body.position.y =
    0.94 + Math.sin(t * 0.003) * 0.006 + speed * 0.027 * Math.sin(phase * 2);
  cable.visible = !step;
  let hand = arms[1].localToWorld(new V(0, -0.58, -0.12));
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
    (near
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
const rim = new T.DirectionalLight(0xffe3bd, 1.6);
rim.position.set(8, 5, 6);
scene.add(rim);
function weather(material) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
#include <color_fragment>

float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
diffuseColor.rgb*=.84+.31*grain;
`,
    );
  };
}
new GLTFLoader().parse(
  train.buffer.slice(train.byteOffset, train.byteOffset + train.byteLength),
  "",
  (g) => {
    g.scene.traverse((m) => {
      if (m.isMesh) {
        m.castShadow = m.receiveShadow = true;
        if (m.material.color.r > 0.96) m.material.emissive.setHex(0xff9c35);
      }
    });
    scene.add(g.scene);
    scene.traverse((o) => {
      if (o.material?.isMeshStandardMaterial) weather(o.material);
    });
    $("start").disabled = false;
    $("start").textContent = "Begin  •  Last Departure";
    $("start").onclick = () => {
      opening.hidden = true;
      started = true;
      hud.hidden = false;
      mira.rotation.y = 1.14;
      arms[1].rotation.z = 0.57;
      requestAnimationFrame(frame);
    };
  },
  (e) => {
    $("start").textContent = "Engine load failed";
    console.error(e);
  },
);
