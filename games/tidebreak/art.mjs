import {
  surface,
  rounded,
  ellipsoid,
  profile,
  tube,
  panel,
  cape,
  bakeRig,
} from "./sculpt.mjs";
import * as T from "three";
export const materials = {};
export function mat(name, color, metalness = 0, roughness = 0.8, emissive = 0) {
  return (materials[name] ??= new T.MeshStandardMaterial({
    color,
    metalness,
    roughness,
    emissive,
    emissiveIntensity: emissive ? 1.5 : 0,
    flatShading: false,
  }));
}
export const stone = surface("limestone", 0xc1b8a0),
  dark = mat("dark", 0x343e4e, 0.45, 0.4),
  gold = surface("aged brass", 0xb19a67, 0.48, 0.44),
  cream = mat("cream", 0xe6d5ad),
  teal = surface("woven teal", 0x294b50, 0, 0.93),
  skin = mat("skin", 0xe3ac8e),
  red = mat("red", 0xc2533c),
  glow = mat("glow", 0x80fff1, 0.3, 0.3, 0x35a89b),
  purple = surface("warden armor", 0x464452, 0.3, 0.55),
  ember = mat("ember", 0xff9d70, 0.2, 0.3, 0xff3615);
const geos = {};
export function box(g, x, y, z, w, h, d, m = stone) {
  const mesh = new T.Mesh((geos.box ??= new T.BoxGeometry(1, 1, 1)), m);
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}
export function cyl(g, x, y, z, r, h, m = stone, top = r, sides = 10) {
  const key = r + ":" + top + ":" + h + ":" + sides;
  const mesh = new T.Mesh(
    (geos[key] ??= new T.CylinderGeometry(top, r, h, sides)),
    m,
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}
export function orb(g, x, y, z, r, m = glow, detail = 1) {
  const mesh = new T.Mesh(
    (geos["orb" + detail] ??= new T.IcosahedronGeometry(1, detail)),
    m,
  );
  mesh.position.set(x, y, z);
  mesh.scale.setScalar(r);
  mesh.castShadow = true;
  g.add(mesh);
  return mesh;
}
export function ring(g, x, y, z, r, tube, m = gold, arc = Math.PI * 2) {
  const key = "ring" + [r, tube, arc].join(":");
  const mesh = new T.Mesh(
    (geos[key] ??= new T.TorusGeometry(r, tube, 6, 40, arc)),
    m,
  );
  mesh.position.set(x, y, z);
  g.add(mesh);
  return mesh;
}
export function hero(enemy = false, boss = false, kind = "melee") {
  const g = new T.Group(),
    rig = new T.Group();
  g.add(rig);
  const coat = enemy ? purple : teal,
    face = enemy ? dark : skin;
  const leather = mat("leather", 0x483d36, 0, 0.95),
    lining = mat("lining", enemy ? 0x352d40 : 0x193d45, 0, 0.98);
  lining.side = T.DoubleSide;
  const cloth = new T.Group();
  rig.add(cloth);
  profile(
    cloth,
    [
      [0.001, 0.91],
      [0.31, 0.92],
      [0.28, 1.08],
      [0.23, 1.24],
      [0.25, 1.49],
      [0.34, 1.67],
      [0.26, 1.79],
      [0.12, 1.81],
    ],
    coat,
    0.72,
  );
  cape(cloth, lining);
  rounded(cloth, 0, 1.17, 0.015, 0.54, 0.095, 0.43, leather);
  rounded(cloth, 0.07, 1.17, 0.25, 0.13, 0.1, 0.035, gold);
  // Cross-body courier harness, stitched lapels and fitted collar.
  tube(
    cloth,
    [
      [-0.24, 1.73, 0.17],
      [-0.1, 1.51, 0.24],
      [0.1, 1.3, 0.22],
      [0.24, 1.18, 0.17],
    ],
    0.031,
    leather,
    "harness",
  );
  for (const side of [-1, 1])
    tube(
      cloth,
      [
        [side * 0.13, 1.78, 0.13],
        [side * 0.2, 1.59, 0.2],
        [side * 0.12, 1.45, 0.2],
      ],
      0.015,
      gold,
      "lapel" + side,
    );
  const collar = profile(
    cloth,
    [
      [0.13, 1.73],
      [0.15, 1.82],
      [0.13, 1.89],
    ],
    coat,
    0.85,
  );
  const head = new T.Group();
  rig.add(head);
  ellipsoid(head, 0, 2.08, 0, 0.19, 0.26, 0.18, face);
  ellipsoid(head, 0, 1.93, 0.065, 0.13, 0.12, 0.12, face);
  for (const side of [-1, 1])
    ellipsoid(head, side * 0.19, 2.065, 0, 0.038, 0.068, 0.034, face);
  if (!enemy) {
    // Layered hair cap with swept fringe and a shaped tied tail.
    const hair = ellipsoid(head, 0, 2.22, -0.035, 0.205, 0.15, 0.19, dark);
    for (let i = 0; i < 6; i++) {
      const lock = ellipsoid(
        head,
        -0.16 + i * 0.06,
        2.18 - i * 0.008,
        0.135,
        0.054,
        0.09,
        0.047,
        dark,
      );
      lock.rotation.z = -0.48;
    }
    for (const side of [-1, 1])
      ellipsoid(head, side * 0.17, 2.065, -0.07, 0.055, 0.16, 0.1, dark);
    tube(
      head,
      [
        [0, 2.14, -0.17],
        [0.035, 2.01, -0.27],
        [0.08, 1.81, -0.26],
        [0.03, 1.72, -0.2],
      ],
      0.074,
      dark,
      "ponytail",
    );
    rounded(head, 0, 2.04, -0.23, 0.13, 0.035, 0.05, gold);
    for (const side of [-1, 1]) {
      ellipsoid(head, side * 0.074, 2.105, 0.165, 0.037, 0.022, 0.016, cream);
      ellipsoid(head, side * 0.074, 2.105, 0.179, 0.012, 0.017, 0.007, dark);
      tube(
        head,
        [
          [side * 0.12, 2.145, 0.16],
          [side * 0.08, 2.15, 0.173],
          [side * 0.04, 2.145, 0.17],
        ],
        0.008,
        dark,
        "brow" + side,
      );
    }
    ellipsoid(head, 0, 2.045, 0.182, 0.024, 0.043, 0.033, skin);
    tube(
      head,
      [
        [-0.043, 1.988, 0.161],
        [0, 1.981, 0.174],
        [0.043, 1.988, 0.161],
      ],
      0.007,
      red,
      "mouth",
    );
  } else {
    profile(
      head,
      [
        [0.001, 1.87],
        [0.15, 1.9],
        [0.22, 2.08],
        [0.22, 2.22],
        [0.11, 2.33],
        [0.001, 2.36],
      ],
      dark,
      0.83,
    );
    rounded(head, 0, 2.12, 0.18, 0.35, 0.035, 0.04, ember);
    panel(
      head,
      [
        [-0.06, 0],
        [0.06, 0],
        [0.1, -0.18],
        [0, -0.27],
        [-0.1, -0.18],
      ],
      0.035,
      gold,
      0,
      2.3,
      0.16,
    );
    if (kind === "ranged")
      for (const side of [-1, 1])
        ellipsoid(head, side * 0.16, 2.12, 0.19, 0.055, 0.065, 0.04, gold);
    if (boss)
      for (let i = 0; i < 7; i++) {
        const a = (i * Math.PI * 2) / 7;
        const horn = tube(
          head,
          [
            [Math.sin(a) * 0.18, 2.25, Math.cos(a) * 0.18],
            [Math.sin(a) * 0.31, 2.43, Math.cos(a) * 0.31],
            [Math.sin(a) * 0.34, 2.64, Math.cos(a) * 0.34],
          ],
          0.035,
          gold,
          "crown" + i,
        );
      }
  }
  const legs = [],
    knees = [],
    arms = [],
    elbows = [];
  for (const side of [-1, 1]) {
    const leg = new T.Group();
    leg.position.set(side * 0.145, 1.03, 0);
    rig.add(leg);
    legs.push(leg);
    ellipsoid(leg, 0, -0.22, 0, 0.12, 0.29, 0.13, coat);
    const knee = new T.Group();
    knee.position.y = -0.45;
    leg.add(knee);
    knees.push(knee);
    ellipsoid(knee, 0, -0.19, 0, 0.095, 0.24, 0.1, leather);
    rounded(knee, 0, -0.4, 0.065, 0.21, 0.19, 0.37, dark, 0.2);
    rounded(knee, 0, -0.485, 0.075, 0.22, 0.045, 0.38, leather);
    rounded(knee, 0, -0.1, 0.09, 0.14, 0.17, 0.035, gold);
    for (let j = 0; j < 3; j++)
      rounded(knee, 0, -0.31 + j * 0.05, 0.14, 0.13, 0.015, 0.025, cream);
    const arm = new T.Group();
    arm.position.set(side * 0.33, 1.69, 0);
    rig.add(arm);
    arms.push(arm);
    ellipsoid(arm, side * 0.025, -0.075, 0, 0.14, 0.15, 0.15, coat);
    const pad = ellipsoid(
      arm,
      side * 0.045,
      -0.015,
      0,
      0.155,
      0.075,
      0.16,
      gold,
    );
    pad.rotation.z = side * 0.25;
    ellipsoid(arm, side * 0.02, -0.21, 0, 0.085, 0.19, 0.085, coat);
    const elbow = new T.Group();
    elbow.position.set(side * 0.02, -0.38, 0);
    arm.add(elbow);
    elbows.push(elbow);
    ellipsoid(elbow, 0, -0.13, 0, 0.076, 0.17, 0.078, leather);
    rounded(elbow, 0, -0.23, 0.015, 0.14, 0.11, 0.15, gold);
    ellipsoid(elbow, 0, -0.31, 0.018, 0.07, 0.095, 0.065, face);
  }
  const sword = new T.Group();
  elbows[1].add(sword);
  sword.position.set(0, -0.32, 0);
  rounded(sword, 0, -0.08, 0, 0.065, 0.23, 0.065, leather);
  rounded(sword, 0, -0.21, 0, 0.33, 0.055, 0.085, gold);
  panel(
    sword,
    [
      [-0.065, -0.25],
      [-0.08, -0.84],
      [0, -0.93],
      [0.08, -0.84],
      [0.065, -0.25],
    ],
    0.035,
    enemy ? ember : surface("blade steel", 0xadc0bd, 0.7, 0.26),
  );
  tube(
    sword,
    [
      [0, -0.24, 0.04],
      [0, -0.88, 0.04],
      [0, -0.91, 0.04],
    ],
    0.009,
    glow,
    "blade-inlay",
  );
  rounded(cloth, 0, 1.49, -0.265, 0.36, 0.38, 0.16, leather, 0.18);
  rounded(cloth, 0, 1.55, -0.36, 0.3, 0.16, 0.035, coat);
  for (const side of [-1, 1])
    rounded(cloth, side * 0.11, 1.45, -0.36, 0.025, 0.27, 0.025, gold);
  rounded(cloth, 0, 1.55, -0.39, 0.07, 0.075, 0.025, gold);
  const scarf = [];
  const scarfMat = enemy ? purple : red;
  profile(
    cloth,
    [
      [0.12, 1.82],
      [0.18, 1.84],
      [0.17, 1.9],
      [0.12, 1.91],
    ],
    scarfMat,
    0.9,
  );
  for (let i = 0; i < 5; i++) {
    const pivot = new T.Group();
    pivot.position.set(-0.13, 1.85 - i * 0.115, -0.21 - i * 0.08);
    rig.add(pivot);
    rounded(pivot, 0, -0.08, 0, 0.15 - i * 0.013, 0.19, 0.022, scarfMat);
    scarf.push(pivot);
  }
  if (boss) {
    g.scale.setScalar(2.3);
    for (const side of [-1, 1]) {
      const fin = panel(
        cloth,
        [
          [0, 0],
          [side * 0.34, 0.2],
          [side * 0.39, -0.25],
          [side * 0.2, -0.5],
        ],
        0.07,
        gold,
        side * 0.28,
        1.72,
        -0.08,
      );
    }
  }
  bakeRig(rig);
  g.userData = { rig, legs, knees, arms, elbows, scarf, sword, head, cloth };
  return g;
}
export function animateHero(g, time, speed, attack = 0, dash = false) {
  const { rig, legs, knees, arms, elbows, scarf, head } = g.userData;
  const move = Math.min(speed, 1),
    phase = time * 10,
    stride = Math.sin(phase) * move;
  rig.position.y = Math.abs(Math.sin(phase)) * move * 0.032;
  rig.rotation.z = Math.sin(phase) * move * 0.035;
  rig.rotation.y = 0;
  legs.forEach((leg, i) => {
    const swing = i ? -stride : stride;
    leg.rotation.x = swing * 0.65;
    knees[i].rotation.x = Math.max(0, -swing) * 0.75;
  });
  arms[0].rotation.x = -stride * 0.45;
  arms[1].rotation.x = stride * 0.4;
  arms[1].rotation.z = 0;
  elbows[0].rotation.x = -0.13;
  elbows[1].rotation.x = -0.18;
  if (attack > 0) {
    const swing = Math.sin(attack * Math.PI);
    arms[1].rotation.x = -1.1;
    arms[1].rotation.z = -swing * 1.8;
    elbows[1].rotation.x = -0.45;
    rig.rotation.y = (attack - 0.5) * 1.35;
  }
  rig.rotation.x = dash ? -0.35 : 0;
  head.rotation.y = Math.sin(time * 0.7) * 0.035 * (1 - move);
  scarf.forEach((s, i) => {
    s.rotation.x = Math.sin(time * 4 + i) * 0.2 + move * 0.3;
    s.rotation.z = Math.sin(time * 3 + i) * 0.08;
  });
}
export function kest() {
  const g = new T.Group();
  ellipsoid(g, 0, 0, 0, 0.28, 0.19, 0.39, gold);
  ellipsoid(g, 0, 0.02, 0.31, 0.19, 0.13, 0.14, dark);
  ellipsoid(g, 0, 0.03, 0.43, 0.1, 0.065, 0.025, glow);
  const wings = [];
  for (const side of [-1, 1]) {
    const wing = new T.Group();
    wing.position.x = side * 0.23;
    g.add(wing);
    wings.push(wing);
    for (let i = 0; i < 4; i++) {
      const feather = panel(
        wing,
        [
          [0, 0.07],
          [side * (0.34 + i * 0.12), 0.13 - i * 0.025],
          [side * (0.68 + i * 0.08), -0.08 - i * 0.03],
          [side * 0.12, -0.12],
        ],
        0.018,
        cream,
        0,
        0,
        -i * 0.08,
      );
      feather.rotation.x = Math.PI / 2;
    }
    tube(
      wing,
      [
        [0, 0, 0],
        [side * 0.45, 0.015, 0.02],
        [side * 0.9, 0.01, -0.08],
      ],
      0.02,
      gold,
      "wing-spar" + side,
    );
  }
  panel(
    g,
    [
      [-0.08, 0],
      [0, 0.23],
      [0.08, 0],
    ],
    0.04,
    gold,
    0,
    0,
    -0.4,
  ).rotation.x = -0.3;
  bakeRig(g);
  g.userData = { wingL: wings[0], wingR: wings[1] };
  return g;
}
export function arch(g, x, z, scale = 1, broken = false) {
  const a = new T.Group();
  a.position.set(x, 0, z);
  a.scale.setScalar(scale);
  g.add(a);
  for (const s of [-1, 1]) {
    box(a, s * 2, 1.8, 0, 0.7, 3.6, 0.8, stone);
    box(a, s * 2, 0.2, 0, 1.1, 0.4, 1.15, dark);
    box(a, s * 2, 3.2, 0, 0.95, 0.15, 1.05, gold);
    cyl(a, s * 2, 3.6, 0, 0.58, 0.35, stone);
  }
  const sweep = broken ? Math.PI * 0.68 : Math.PI;
  const count = broken ? 9 : 13;
  for (let i = 0; i < count; i++) {
    const from = (i / count) * sweep + 0.012,
      to = ((i + 1) / count) * sweep - 0.012;
    const points = [];
    for (let k = 0; k <= 4; k++) {
      const t = from + ((to - from) * k) / 4;
      points.push([Math.cos(t) * 2.36, Math.sin(t) * 2.36]);
    }
    for (let k = 4; k >= 0; k--) {
      const t = from + ((to - from) * k) / 4;
      points.push([Math.cos(t) * 1.64, Math.sin(t) * 1.64]);
    }
    panel(a, points, 0.65, stone, 0, 3.6, -0.325);
  }
  ring(a, 0, 3.6, 0.35, 1.68, 0.027, gold, sweep);
  if (!broken) {
    orb(a, 0, 5.7, 0, 0.19, glow);
  }
  return a;
}
export function beacon(type = "node") {
  const g = new T.Group();
  cyl(g, 0, 0.14, 0, 0.95, 0.28, dark);
  cyl(g, 0, 0.35, 0, 0.65, 0.2, gold);
  if (type === "memory") {
    cyl(g, 0, 0.8, 0, 0.14, 0.85, gold);
    const gem = orb(g, 0, 1.55, 0, 0.34, glow, 0);
    gem.scale.y = 1.65;
    g.userData.gem = gem;
  } else {
    cyl(g, 0, 0.8, 0, 0.4, 0.9, stone, 0.27);
    cyl(g, 0, 1.2, 0, 0.53, 0.12, gold);
    const gem = orb(g, 0, 1.85, 0, 0.35, type === "cache" ? gold : glow, 0);
    gem.scale.y = 1.8;
    g.userData.gem = gem;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      box(
        g,
        Math.sin(a) * 0.56,
        1.7,
        Math.cos(a) * 0.56,
        0.08,
        1.1,
        0.08,
        gold,
      );
    }
    ring(g, 0, 1.75, 0, 0.65, 0.027, gold).rotation.x = Math.PI / 2;
  }
  return g;
}
