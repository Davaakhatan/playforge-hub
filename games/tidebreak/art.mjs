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
export const stone = mat("stone", 0xaaa695),
  dark = mat("dark", 0x343e4e, 0.45, 0.4),
  gold = mat("gold", 0xc39954, 0.75, 0.28),
  cream = mat("cream", 0xe6d5ad),
  teal = mat("teal", 0x135b65, 0.25, 0.6),
  skin = mat("skin", 0xe3ac8e),
  red = mat("red", 0xc2533c),
  glow = mat("glow", 0x80fff1, 0.3, 0.3, 0x35a89b),
  purple = mat("purple", 0x553957, 0.4, 0.3),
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
export function hero(enemy = false, boss = false) {
  const g = new T.Group(),
    rig = new T.Group();
  g.add(rig);
  const coat = enemy ? purple : teal,
    face = enemy ? dark : skin;
  cyl(rig, 0, 1.05, 0, 0.31, 0.72, coat, 0.24);
  cyl(rig, 0, 0.72, 0, 0.41, 0.35, coat, 0.28);
  box(rig, 0, 1.17, 0.2, 0.47, 0.42, 0.16, enemy ? dark : gold);
  box(rig, 0, 0.85, 0, 0.66, 0.1, 0.51, gold);
  const neck = cyl(rig, 0, 1.52, 0, 0.12, 0.16, face);
  const head = orb(rig, 0, 1.79, 0, 0.27, face, 2);
  head.scale.set(0.25, 0.31, 0.26);
  if (!enemy) {
    const hair = orb(rig, 0, 1.92, -0.05, 0.28, dark, 2);
    hair.scale.set(0.27, 0.21, 0.28);
    box(rig, -0.23, 1.78, -0.05, 0.07, 0.4, 0.32, dark);
    box(rig, 0.23, 1.8, -0.05, 0.07, 0.31, 0.32, dark);
    const pony = orb(rig, 0, 1.64, -0.33, 0.18, dark);
    pony.scale.set(0.12, 0.28, 0.16);
    box(rig, 0, 1.57, 0.08, 0.52, 0.13, 0.54, red);
    for (const x of [-0.095, 0.095]) {
      box(rig, x, 1.8, 0.243, 0.047, 0.041, 0.035, dark);
    }
    box(rig, 0, 1.69, 0.255, 0.065, 0.024, 0.025, red);
  } else {
    ring(rig, 0, 1.83, 0.12, 0.31, 0.045, gold).rotation.x = 0.3;
    box(rig, 0, 1.79, 0.25, 0.4, 0.055, 0.07, ember);
    cyl(rig, 0, 2.13, 0, 0.3, 0.14, gold, 0.4);
  }
  const legs = [],
    arms = [];
  for (const x of [-0.19, 0.19]) {
    const pivot = new T.Group();
    pivot.position.set(x, 0.77, 0);
    rig.add(pivot);
    cyl(pivot, 0, -0.27, 0, 0.12, 0.48, dark, 0.13);
    box(pivot, 0, -0.52, 0.075, 0.26, 0.22, 0.42, dark);
    box(pivot, 0, -0.24, 0.13, 0.16, 0.22, 0.05, gold);
    legs.push(pivot);
  }
  for (const x of [-0.43, 0.43]) {
    const pivot = new T.Group();
    pivot.position.set(x, 1.4, 0);
    rig.add(pivot);
    orb(pivot, 0, -0.025, 0, 0.19, gold);
    cyl(pivot, 0, -0.24, 0, 0.1, 0.4, coat);
    cyl(pivot, 0, -0.46, 0, 0.115, 0.19, gold);
    orb(pivot, 0, -0.59, 0, 0.105, face);
    arms.push(pivot);
  }
  const sword = new T.Group();
  arms[1].add(sword);
  sword.position.set(0, -0.6, 0);
  box(sword, 0, -0.1, 0, 0.09, 0.26, 0.09, dark);
  box(sword, 0, -0.23, 0, 0.4, 0.065, 0.1, gold);
  box(sword, 0, -0.72, 0, 0.11, 0.98, 0.07, enemy ? ember : glow);
  const tip = cyl(sword, 0, -1.23, 0, 0.07, 0.17, enemy ? ember : glow, 0, 4);
  tip.rotation.z = Math.PI;
  box(rig, 0, 1.2, -0.3, 0.42, 0.55, 0.21, dark);
  orb(rig, 0, 1.24, -0.45, 0.13, glow);
  const scarf = [];
  for (let i = 0; i < 4; i++) {
    const f = box(
      rig,
      0.08,
      1.44 - i * 0.15,
      -0.36 - i * 0.11,
      0.34 - i * 0.03,
      0.21,
      0.035,
      enemy ? purple : red,
    );
    scarf.push(f);
  }
  if (boss) {
    g.scale.setScalar(2.3);
    for (let i = 0; i < 5; i++) {
      const spike = cyl(
        rig,
        Math.sin(i * 1.25) * 0.35,
        2.35,
        Math.cos(i * 1.25) * 0.35,
        0.06,
        0.55,
        gold,
        0,
      );
      spike.rotation.z = (i - 2) * 0.18;
    }
  }
  g.userData = { rig, legs, arms, scarf, sword };
  return g;
}
export function animateHero(g, time, speed, attack = 0, dash = false) {
  const { rig, legs, arms, scarf } = g.userData;
  const stride = Math.sin(time * 11) * Math.min(speed, 1);
  rig.position.y = Math.abs(Math.sin(time * 11)) * Math.min(speed, 1) * 0.055;
  legs[0].rotation.x = stride * 0.6;
  legs[1].rotation.x = -stride * 0.6;
  arms[0].rotation.x = -stride * 0.5;
  arms[1].rotation.x = stride * 0.4;
  arms[1].rotation.z = 0;
  rig.rotation.y = 0;
  if (attack > 0) {
    const swing = Math.sin(attack * Math.PI);
    arms[1].rotation.x = -1.3;
    arms[1].rotation.z = -swing * 1.6;
    rig.rotation.y = (attack - 0.5) * 1.2;
  }
  if (dash) {
    rig.rotation.x = -0.35;
    arms[0].rotation.x = 0.8;
  } else rig.rotation.x = 0;
  scarf.forEach((s, i) => {
    s.rotation.x = Math.sin(time * 4 + i) * 0.18 + speed * 0.15;
    s.rotation.z = Math.sin(time * 3 + i) * 0.09;
  });
}
export function kest() {
  const g = new T.Group();
  orb(g, 0, 0, 0, 0.33, gold, 2);
  box(g, 0, 0.03, 0.27, 0.27, 0.09, 0.06, glow);
  const wingL = box(g, -0.62, 0, 0, 0.8, 0.055, 0.29, cream),
    wingR = box(g, 0.62, 0, 0, 0.8, 0.055, 0.29, cream);
  ring(g, 0, 0, 0, 0.45, 0.025, gold).rotation.x = Math.PI / 2;
  g.userData = { wingL, wingR };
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
  const arc = ring(
    a,
    0,
    3.6,
    0,
    2,
    0.36,
    stone,
    broken ? Math.PI * 0.65 : Math.PI,
  );
  arc.castShadow = true;
  ring(a, 0, 3.6, 0, 1.58, 0.045, gold, broken ? Math.PI * 0.5 : Math.PI);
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
