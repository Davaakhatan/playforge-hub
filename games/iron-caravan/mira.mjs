import { boot, gloves, dress, patterns, coatPanel } from "./tailoring.mjs";
import * as T from "three";
import { portrait } from "./portrait.mjs";
import { bindEngineer } from "./rig.mjs";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const V = T.Vector3,
  tau = Math.PI * 2;
const brass = 0xd49950,
  steel = 0x303038,
  coat = 0x6a5e42,
  trim = 0x93835b,
  saddle = 0x653721,
  hide = 0x3a201a,
  skin = 0xa66347,
  hair = 0x241716,
  rust = 0x78362c,
  canvas = 0x403c40;
function joint(parent, x, y, z) {
  const g = new T.Bone();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
// Each rigid joint has a single vertex-coloured mesh. Only cloth and joints move at runtime.
export function createMira(scene, atlas, wardrobe = new T.Texture()) {
  const root = joint(scene, 9, 4, 13),
    torso = joint(root, 0, 0.94, 0),
    head = joint(torso, 0, 0.593, -0.02);
  const batches = new Map(),
    limbs = [];
  function add(parent, color, g, pattern) {
    if (!batches.has(parent)) batches.set(parent, []);
    const tintMap = g.userData.tint,
      index = g.index;
    if (g.index) g = g.toNonIndexed();
    dress(g, pattern);
    const tint = new T.Color(pattern ? 0xf7eee5 : color),
      rgb = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i);
    if (tintMap)
      for (let i = 0; i < rgb.length; i++)
        rgb[i] *= tintMap[3 * index.getX(Math.floor(i / 3)) + (i % 3)];
    g.setAttribute("color", new T.BufferAttribute(rgb, 3));
    const family = pattern
      ? 5
      : [coat, canvas, trim, rust, 0x70221e, 0x874130].includes(color)
        ? 3
        : [saddle, hide].includes(color)
          ? 4
          : color === brass
            ? 9
            : color === steel
              ? 2
              : [skin, 0xc78056].includes(color)
                ? 8
                : 5;
    g.setAttribute(
      "finish",
      new T.BufferAttribute(
        new Float32Array(g.attributes.position.count).fill(family),
        1,
      ),
    );
    batches.get(parent).push(g);
  }
  function oval(p, c, x, y, z, w, h, d, a = 0) {
    add(
      p,
      c,
      new T.SphereGeometry(1, w < 0.016 ? 8 : 16, w < 0.016 ? 5 : 12)
        .scale(w, h, d)
        .rotateZ(a)
        .translate(x, y, z),
    );
  }
  function box(p, c, x, y, z, w, h, d, a = 0) {
    add(
      p,
      c,
      new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * 0.23)
        .rotateZ(a)
        .translate(x, y, z),
    );
  }
  function line(p, c, r, ...points) {
    const path = new T.CatmullRomCurve3(points.map((v) => new V(...v)));
    add(
      p,
      c,
      new T.TubeGeometry(
        path,
        points.length === 2 ? 1 : points.length * (p === head ? 4 : 2),
        r,
        6,
        false,
      ),
    );
  }
  // Horizontal cross sections, from hem to collar, with optional forward offsets and folds.
  function loft(p, c, rows, fold = 0, pattern) {
    const xyz = [],
      indices = [],
      n = 32;
    const folded = [
      patterns.sleeve,
      patterns.shin,
      patterns.thigh,
      patterns.cuff,
    ].includes(pattern);
    if (folded) {
      const section = new T.CatmullRomCurve3(
        rows.map(([y, w, d]) => new V(y, w, d)),
      );
      const offsets = new T.CatmullRomCurve3(
        rows.map(([y, , d, z = 0]) => new V(y, z, d)),
      );
      rows = Array.from({ length: 33 }, (_, k) => {
        const { x: y, y: w, z: d } = section.getPoint(k / 32);
        return [y, w, d, offsets.getPoint(k / 32).y];
      });
    }
    rows.forEach(([y, w, d, z = 0], i) => {
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n,
          phase = folded ? i * 0.22 : i,
          crease = folded
            ? Math.sin(a * 2 + phase * 0.44) *
              Math.sin((i * Math.PI) / 32) *
              (pattern === patterns.cuff ? 0.004 : 0.013)
            : 0,
          f =
            1 +
            fold *
              (Math.sin(7 * a + phase * 0.6) +
                0.45 * Math.cos(11 * a - phase * 0.8));
        xyz.push(Math.sin(a) * w * f, y + crease, z + Math.cos(a) * d * f);
        if (i) {
          const k = i * n + j,
            l = i * n + ((j + 1) % n);
          indices.push(k - n, l - n, k, k, l - n, l);
        }
      }
    });
    for (let j = 1; j < n - 1; j++) {
      const k = n * (rows.length - 1);
      indices.push(0, j + 1, j, k, k + j, k + j + 1);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    add(p, c, g, pattern);
  }
  // A fitted field coat, wide shoulders, double leather belt and split riding skirt.
  loft(
    torso,
    coat,
    [
      [-0.108, 0.206, 0.15],
      [-0.06, 0.193, 0.14],
      [-0.023, 0.182, 0.136],
      [0.023, 0.178, 0.132],
      [0.066, 0.169, 0.129],
      [0.119, 0.163, 0.119],
      [0.141, 0.18, 0.137],
      [0.16, 0.165, 0.125],
      [0.224, 0.166, 0.125],
      [0.32, 0.19, 0.153, -0.015],
      [0.38, 0.201, 0.156, -0.016],
      [0.433, 0.197, 0.135],
      [0.49, 0.215, 0.106],
      [0.528, 0.169, 0.089],
      [0.55, 0.087, 0.078],
    ],
    0.025,
    patterns.bodice,
  );
  loft(torso, 0x7e4936, [
    [0.51, 0.082, 0.078],
    [0.59, 0.052, 0.055],
    [0.655, 0.048, 0.054, 0.006],
  ]);
  loft(torso, hide, [
    [0.036, 0.19, 0.15],
    [0.104, 0.185, 0.146],
  ]);
  for (let y of [0.04, 0.101])
    loft(torso, saddle, [
      [y, 0.19, 0.151],
      [y + 0.008, 0.19, 0.151],
    ]);
  box(torso, brass, 0, 0.068, -0.153, 0.096, 0.064, 0.015);
  box(torso, hide, 0, 0.068, -0.164, 0.068, 0.041, 0.009);
  for (let i = 0; i < 5; i++)
    oval(
      torso,
      brass,
      0.008,
      0.165 + i * 0.052,
      -[0.13, 0.132, 0.153, 0.173, 0.176][i],
      0.009,
      0.009,
      0.006,
    );
  for (let s of [-1, 1]) {
    // Folded lapel with a contrasting welt and a shaped chest seam.
    const lapel = new T.Shape();
    lapel.moveTo(s * 0.016, 0.328);
    lapel.lineTo(s * 0.066, 0.456);
    lapel.lineTo(s * 0.137, 0.497);
    lapel.lineTo(s * 0.124, 0.454);
    lapel.lineTo(s * 0.106, 0.451);
    lapel.lineTo(s * 0.116, 0.436);
    lapel.closePath();
    const panel = new T.ShapeGeometry(lapel);
    panel.rotateY(Math.PI);
    const pp = panel.attributes.position;
    for (let k = 0; k < pp.count; k++)
      pp.setZ(k, -0.189 + 0.54 * (pp.getY(k) - 0.328));
    panel.computeVertexNormals();
    add(torso, coat, panel.toNonIndexed());
    line(
      torso,
      trim,
      0.002,
      [s * 0.016, 0.328, -0.19],
      [s * 0.116, 0.436, -0.132],
      [s * 0.106, 0.451, -0.125],
    );
    const pouch = joint(torso, 0.172 * s, -0.069, 0.103);
    pouch.rotation.z = s * 0.12;
    box(pouch, hide, 0, 0, 0, 0.106, 0.157, 0.129);
    box(pouch, saddle, 0, 0.039, 0.052, 0.111, 0.075, 0.042);
    for (let side of [-1, 1]) {
      line(
        pouch,
        saddle,
        0.002,
        [side * 0.044, -0.07, 0.066],
        [side * 0.044, 0.02, 0.066],
      );
      oval(pouch, brass, side * 0.04, -0.058, 0.067, 0.004, 0.004, 0.003);
    }
    box(pouch, brass, 0, 0.022, 0.078, 0.024, 0.019, 0.01);
    line(
      torso,
      trim,
      0.003,
      [s * 0.171, 0.42, 0.068],
      [s * 0.145, 0.28, 0.092],
      [s * 0.131, 0.12, 0.085],
    );
    line(
      torso,
      trim,
      0.004,
      [s * 0.052, 0.516, -0.091],
      [s * 0.106, 0.425, -0.135],
      [s * 0.021, 0.31, -0.171],
    );
  }
  // Fasten the placket between the folded lapels.
  for (const side of [-1, 1]) {
    line(
      torso,
      0x523824,
      0.004,
      [side * 0.013, 0.103, -0.143],
      [side * 0.013, 0.213, -0.133],
      [side * 0.013, 0.328, -0.18],
      [side * 0.042, 0.408, -0.168],
      [side * 0.087, 0.474, -0.11],
    );
    line(
      torso,
      0xaf8d58,
      0.0017,
      [side * 0.019, 0.103, -0.143],
      [side * 0.019, 0.213, -0.135],
      [side * 0.019, 0.328, -0.178],
      [side * 0.049, 0.408, -0.171],
      [side * 0.093, 0.474, -0.11],
    );
  }
  // Double belt and the small open-ended spanner hanging behind the right hip.
  loft(torso, hide, [
    [-0.042, 0.236, 0.189],
    [0.021, 0.217, 0.17],
  ]);
  box(torso, brass, 0, -0.014, -0.177, 0.092, 0.057, 0.012);
  box(torso, saddle, 0, -0.014, -0.186, 0.071, 0.039, 0.009);
  for (let n = 0; n < 22; n++) {
    const a = (n * tau) / 22;
    oval(
      torso,
      brass,
      0.224 * Math.sin(a),
      -0.013,
      0.177 * Math.cos(a),
      0.005,
      0.005,
      0.005,
    );
  }
  const wrench = joint(torso, 0.071, -0.039, 0.164);
  const nickel = 0x9c9385;
  box(wrench, nickel, 0, -0.083, 0, 0.021, 0.155, 0.012);
  box(wrench, steel, 0, -0.083, 0.006, 0.008, 0.111, 0.002);
  for (let s of [-1, 1]) {
    const y = s === 1 ? -0.008 : -0.16;
    line(
      wrench,
      nickel,
      0.007,
      [-0.019, y + s * 0.018, 0],
      [-0.018, y, 0],
      [0, y - s * 0.012, 0],
      [0.018, y, 0],
      [0.019, y + s * 0.018, 0],
    );
    // Chest pockets and turned flaps follow the plane of the jacket.
    const pocket = joint(torso, s * 0.084, 0.323, -0.128);
    pocket.rotation.y = -s * 0.47;
    box(pocket, coat, 0, 0, 0, 0.086, 0.1, 0.018);
    box(pocket, coat, 0, 0.039, -0.011, 0.09, 0.03, 0.008);
    line(
      pocket,
      trim,
      0.0016,
      [-0.044, 0.03, -0.017],
      [0, 0.018, -0.017],
      [0.044, 0.03, -0.017],
    );
    line(
      pocket,
      trim,
      0.0015,
      [-0.04, -0.045, -0.01],
      [0, -0.05, -0.01],
      [0.04, -0.045, -0.01],
    );
    for (let j = -1; j < 2; j++)
      line(
        pocket,
        coat,
        0.0018,
        [j * 0.005, -0.045, -0.01],
        [j * 0.005, 0.018, -0.01],
      );
    oval(pocket, brass, 0, 0.035, -0.017, 0.006, 0.006, 0.004);
    for (const edge of [-1, 1])
      line(
        pocket,
        trim,
        0.0014,
        [edge * 0.039, 0.018, -0.01],
        [edge * 0.039, -0.046, -0.01],
      );
  }
  for (const d of [-1, 1]) {
    for (const y of [-0.013, 0.068]) {
      const x = d * (y > 0 ? 0.127 : 0.149);
      const z = y > 0 ? -0.112 : -0.134;
      const loop = joint(torso, x * 0.79, y, z * 0.77);
      loop.rotation.y = -d * 0.66;
      box(loop, saddle, 0, 0, 0, 0.022, 0.075, 0.017);
      for (const edge of [-1, 1])
        oval(loop, brass, 0, edge * 0.026, -0.009, 0.0035, 0.0035, 0.002);
    }
    line(
      torso,
      trim,
      0.0017,
      [d * 0.118, 0.103, -0.101],
      [d * 0.11, 0.16, -0.103],
      [d * 0.118, 0.264, -0.128],
    );
  }
  // Diagonal harness contoured to the coat with stitched edges, buckles and a hanging flask.
  for (const side of [1, -1]) {
    for (let i = -4; i <= 4; i++) {
      const dx = i * 0.005;
      line(
        torso,
        Math.abs(i) === 4 ? 0x976341 : saddle,
        0.0037,
        [-0.133 + dx, 0.04, side * 0.108],
        [-0.084 + dx, 0.14, side * 0.128],
        [0.01 + dx, 0.29, side * (side === 1 ? 0.143 : 0.184)],
        [0.064 + dx, 0.374, side * (side === 1 ? 0.14 : 0.179)],
        [0.104 + dx, 0.436, side * (side === 1 ? 0.12 : 0.14)],
        [0.142 + dx, 0.505, side * 0.067],
        [0.139 + dx, 0.538, 0],
      );
    }
  }
  for (let [x, y, z] of [
    [0.085, 0.41, 0.133],
    [-0.073, 0.163, 0.14],
  ]) {
    box(torso, brass, x, y, z, 0.062, 0.049, 0.013, -0.55);
    box(torso, hide, x, y, z + 0.008, 0.046, 0.032, 0.007, -0.55);
  }
  for (let j = 0; j <= 6; j++) {
    const t = j / 6;
    const x = -0.084 + 0.094 * t,
      y = 0.14 + 0.15 * t,
      z = -0.137 - 0.047 * t;
    oval(torso, 0x241919, x, y, z, 0.004, 0.004, 0.002);
  }
  box(torso, brass, 0.069, 0.375, -0.181, 0.06, 0.048, 0.012, -0.55);
  box(torso, hide, 0.069, 0.375, -0.19, 0.045, 0.033, 0.008, -0.55);
  for (const d of [-1, 1]) {
    for (let i = 0; i < 23; i++) {
      const t = i / 22;
      const x = -0.082 + 0.19 * t + d * 0.016,
        y = 0.143 + 0.29 * t;
      const z = -(0.138 + 0.052 * Math.sin(t * Math.PI));
      line(torso, 0xbb905a, 0.0013, [x, y, z], [x + 0.003, y + 0.005, z]);
    }
  }
  const flask = joint(torso, -0.139, -0.014, 0.126);
  flask.rotation.z = -0.42;
  loft(flask, brass, [
    [-0.161, 0.042, 0.042],
    [-0.148, 0.049, 0.049],
    [-0.024, 0.049, 0.049],
    [0.004, 0.025, 0.025],
    [0.028, 0.024, 0.024],
  ]);
  for (const y of [-0.15, -0.054, 0.012])
    loft(flask, hide, [
      [y, 0.051, 0.051],
      [y + 0.015, 0.051, 0.051],
    ]);
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6;
    line(
      flask,
      saddle,
      0.003,
      [0.05 * Math.sin(a), -0.14, 0.05 * Math.cos(a)],
      [0.05 * Math.sin(a), -0.035, 0.05 * Math.cos(a)],
    );
  }
  const animateHead = portrait(head, atlas);
  oval(head, hair, 0, 0.173, 0.047, 0.078, 0.083, 0.069);
  for (const s of [-1, 1]) {
    oval(head, skin, s * 0.076, 0.104, 0.004, 0.011, 0.026, 0.015);
    oval(head, 0x864731, s * 0.084, 0.106, 0.001, 0.004, 0.016, 0.009);
    oval(head, brass, s * 0.082, 0.081, -0.001, 0.004, 0.006, 0.004);
  }
  oval(head, hair, -0.014, 0.084, 0.129, 0.052, 0.044, 0.043);
  line(head, brass, 0.0026, [-0.065, 0.022, 0.178], [0.034, 0.135, 0.161]);
  add(
    head,
    brass,
    new T.TorusGeometry(0.012, 0.0023, 6, 20).translate(0.034, 0.135, 0.161),
  );
  for (const s of [-1, 1]) {
    const hip = joint(root, s * 0.093, 0.94, 0),
      knee = joint(hip, 0, -0.433, 0),
      foot = joint(knee, 0, -0.408, 0);
    const arm = joint(torso, s * 0.169, 0.469, 0),
      elbow = joint(arm, 0, -0.31, 0),
      hand = joint(elbow, 0, -0.256, 0);
    hand.name = s === 1 ? "Reel hand" : "Free hand";
    limbs.push({ hip, knee, foot, arm, elbow, hand });
    loft(
      hip,
      canvas,
      [
        [-0.484, 0.058, 0.061],
        [-0.431, 0.072, 0.075],
        [-0.403, 0.079, 0.08],
        [-0.392, 0.071, 0.076],
        [-0.386, 0.075, 0.074],
        [-0.378, 0.075, 0.077],
        [-0.34, 0.07, 0.08],
        [-0.2, 0.092, 0.109],
        [-0.103, 0.081, 0.094],
        [-0.053, 0.067, 0.069],
        [0.009, 0.05, 0.046],
      ],
      0.033,
      patterns.thigh,
    );
    if (s > 0)
      loft(hip, hide, [
        [-0.303, 0.086, 0.101],
        [-0.268, 0.087, 0.102],
      ]);
    if (s === 1) {
      const carrier = joint(hip, 0.049, -0.305, -0.094);
      carrier.rotation.y = -0.43;
      box(carrier, hide, 0, 0, 0, 0.117, 0.221, 0.038);
      for (const edge of [-1, 1]) {
        line(
          carrier,
          0xa67647,
          0.002,
          [edge * 0.052, -0.101, -0.02],
          [edge * 0.052, 0.1, -0.02],
        );
        for (const y of [-0.095, 0.092])
          oval(carrier, brass, edge * 0.046, y, -0.021, 0.004, 0.004, 0.003);
      }
      for (const y of [-0.032, 0.07]) {
        box(carrier, saddle, 0, y, -0.021, 0.124, 0.032, 0.011);
        oval(carrier, brass, 0.036, y, -0.028, 0.005, 0.005, 0.002);
      }
    }
    loft(
      knee,
      canvas,
      [
        [-0.38, 0.052, 0.057],
        [-0.24, 0.053, 0.055, 0.016],
        [-0.168, 0.067, 0.073, 0.015],
        [-0.139, 0.087, 0.088, 0.012],
        [-0.121, 0.07, 0.073, 0.007],
        [-0.11, 0.082, 0.085, 0.01],
        [-0.093, 0.069, 0.069],
        [-0.074, 0.081, 0.08],
        [-0.027, 0.079, 0.084],
        [0.019, 0.083, 0.087],
        [0.048, 0.066, 0.066],
      ],
      0.032,
      patterns.shin,
    );
    loft(
      knee,
      hide,
      [
        [-0.429, 0.061, 0.067],
        [-0.349, 0.061, 0.071],
        [-0.28, 0.07, 0.077, 0.014],
        [-0.168, 0.084, 0.094, 0.014],
      ],
      0.018,
      patterns.boot,
    );
    for (const y of [-0.354, -0.201]) {
      let r = y < -0.3 ? 0.066 : 0.086;
      loft(knee, saddle, [
        [y, r, r + 0.012, 0.009],
        [y + 0.029, r, r + 0.012, 0.009],
      ]);
      const clasp = joint(knee, s * r * 0.84, y + 0.013, -r * 0.53);
      clasp.rotation.y = -s * 0.92;
      box(clasp, brass, 0, 0, 0, 0.044, 0.038, 0.008);
      box(clasp, hide, 0, 0, -0.006, 0.033, 0.027, 0.006);
      line(clasp, brass, 0.002, [-0.018, 0, -0.009], [0.008, 0, -0.009]);
    }
    for (let j = 0; j < 7; j++) {
      const y = -0.37 + 0.026 * j;
      for (let d of [-1, 1]) {
        const z = -0.069 - (0.004 * j) / 7;
        oval(knee, brass, d * 0.026, y, z, 0.005, 0.005, 0.004);
        line(
          knee,
          saddle,
          0.0032,
          [d * 0.026, y, z],
          [0, y + 0.012, z - 0.014],
          [-d * 0.026, y + 0.026, z - 0.003],
        );
      }
    }
    for (const d of [-1, 1]) {
      line(
        knee,
        saddle,
        0.003,
        [0, -0.217, -0.081],
        [d * 0.027, -0.206, -0.1],
        [d * 0.036, -0.22, -0.103],
        [0, -0.219, -0.087],
        [d * 0.028, -0.265, -0.093],
      );
    }
    boot(foot, { add, line, box, hide, saddle });
    loft(
      arm,
      coat,
      [
        [-0.287, 0.055, 0.059],
        [-0.24, 0.069, 0.067],
        [-0.206, 0.068, 0.068],
        [-0.178, 0.087, 0.091],
        [-0.146, 0.08, 0.078],
        [-0.091, 0.088, 0.09],
        [-0.068, 0.081, 0.082],
        [-0.027, 0.092, 0.092],
        [0.022, 0.081, 0.086],
        [0.052, 0.058, 0.077],
        [0.07, 0.021, 0.035],
      ],
      0.038,
      patterns.sleeve,
    );
    loft(
      arm,
      trim,
      [
        [-0.306, 0.068, 0.071],
        [-0.295, 0.079, 0.081],
        [-0.278, 0.081, 0.081],
        [-0.268, 0.081, 0.081],
        [-0.259, 0.082, 0.084],
        [-0.247, 0.085, 0.085],
        [-0.222, 0.088, 0.088],
      ],
      0.015,
      patterns.cuff,
    );
    for (let j = 0; j < 2; j++) {
      const pts = [];
      for (let k = 0; k <= 32; k++) {
        const a = (tau * k) / 32,
          r = 0.083 + 0.002 * Math.cos(5 * a);
        pts.push([
          r * Math.sin(a),
          -0.28 + j * 0.033 + 0.007 * Math.sin(a * 2),
          r * Math.cos(a),
        ]);
      }
      line(arm, 0x8a6850, 0.0025, ...pts);
    }

    loft(
      elbow,
      skin,
      [
        [-0.27, 0.037, 0.041],
        [-0.178, 0.043, 0.045],
        [-0.08, 0.054, 0.054],
        [-0.034, 0.055, 0.056],
        [0.046, 0.052, 0.053],
      ],
      0,
      patterns.wrist,
    );
    loft(elbow, hide, [
      [-0.269, 0.05, 0.051],
      [-0.219, 0.054, 0.056],
    ]);
    limbs.at(-1).curl = gloves(hand, s, {
      joint,
      loft,
      line,
      oval,
      hide,
      saddle,
      skin,
      brass,
    });
    if (s === 1) {
      loft(elbow, steel, [
        [-0.26, 0.06, 0.063],
        [-0.21, 0.073, 0.074],
        [-0.089, 0.082, 0.084],
        [-0.037, 0.075, 0.079],
      ]);
      for (const y of [-0.252, -0.219, -0.084, -0.047]) {
        const r = 0.073 + (y + 0.25) * 0.085;
        loft(elbow, brass, [
          [y, r, r],
          [y + 0.012, r, r],
        ]);
        for (let i = 0; i < 10; i++)
          oval(
            elbow,
            hide,
            r * Math.cos((i * tau) / 10),
            y + 0.006,
            r * Math.sin((i * tau) / 10),
            0.005,
            0.005,
            0.005,
          );
      }
      for (let j = 0; j < 8; j++) {
        const a = (j * tau) / 8;
        line(
          elbow,
          brass,
          0.006,
          [0.076 * Math.sin(a), -0.214, 0.076 * Math.cos(a)],
          [0.086 * Math.sin(a), -0.08, 0.086 * Math.cos(a)],
        );
      }
      for (const y of [-0.2, -0.105]) {
        loft(elbow, 0x765135, [
          [y, 0.084, 0.086],
          [y + 0.007, 0.084, 0.086],
        ]);
        for (let j = 0; j < 16; j++) {
          const a = (tau * (j + 0.5)) / 16;
          oval(
            elbow,
            brass,
            0.085 * Math.sin(a),
            y + 0.003,
            0.087 * Math.cos(a),
            0.003,
            0.003,
            0.003,
          );
        }
      }
      for (let y of [-0.242, -0.068]) {
        line(
          elbow,
          saddle,
          0.014,
          [0.063, y, -0.059],
          [0.096, y, -0.052],
          [0.108, y, -0.022],
          [0.092, y, 0.008],
          [0.066, y, 0.033],
        );
      }
      // Inset cyan window and retaining clamps on the outer face of the reel.
      box(elbow, brass, 0.037, -0.146, -0.074, 0.066, 0.124, 0.018);
      box(elbow, steel, 0.037, -0.146, -0.086, 0.047, 0.112, 0.012);
      oval(elbow, 0x30adaf, 0.037, -0.145, -0.093, 0.018, 0.049, 0.006);
      line(elbow, 0x98f9e1, 0.003, [0.037, -0.182, -0.1], [0.037, -0.11, -0.1]);
      for (const y of [-0.206, -0.088])
        for (const x of [0.014, 0.061])
          oval(elbow, brass, x, y, -0.093, 0.005, 0.005, 0.005);
      box(elbow, brass, 0.05, -0.146, 0.058, 0.055, 0.107, 0.045);
      box(elbow, 0x40e7e2, 0.052, -0.146, 0.082, 0.031, 0.081, 0.009);
      line(
        elbow,
        steel,
        0.028,
        [0.085, -0.044, -0.024],
        [0.081, -0.291, -0.024],
      );
      for (let y of [-0.277, -0.197, -0.111])
        line(
          elbow,
          brass,
          0.034,
          [0.081, y, -0.024],
          [0.081, y + 0.016, -0.024],
        );
    }
  }
  // Reinforced hems sit outside the brass eyelets.
  for (const { foot, knee } of limbs) {
    for (let side of [-1, 1])
      line(
        knee,
        saddle,
        0.0035,
        [side * 0.04, -0.381, -0.058],
        [side * 0.045, -0.277, -0.058],
        [side * 0.048, -0.171, -0.067],
      );
  }
  // Retaining lip around the lantern and two strands of braided trim.
  for (const y of [-0.157, -0.04])
    loft(flask, brass, [
      [y, 0.052, 0.052],
      [y + 0.005, 0.052, 0.052],
    ]);
  for (const { elbow } of limbs) {
    for (const y of [-0.266, -0.231])
      loft(elbow, saddle, [
        [y, 0.056, 0.057],
        [y + 0.007, 0.056, 0.057],
      ]);
  }
  // A sagging tool strap passes below the cinched waist.
  for (let edge = -4; edge <= 4; edge++) {
    const pts = [];
    for (let k = 0; k <= 40; k++) {
      const a = (tau * k) / 40;
      pts.push([
        0.253 * Math.sin(a),
        -0.065 - 0.036 * Math.sin(a) + edge * 0.005,
        0.21 * Math.cos(a),
      ]);
    }
    line(torso, Math.abs(edge) === 4 ? 0x916345 : saddle, 0.0036, ...pts);
  }
  box(torso, brass, 0.055, -0.074, -0.21, 0.062, 0.051, 0.009, -0.16);
  box(torso, hide, 0.055, -0.074, -0.22, 0.046, 0.036, 0.007, -0.16);
  for (let j = -3; j < 4; j++)
    oval(
      torso,
      brass,
      0.252 * Math.sin(j * 0.34),
      -0.065 - 0.036 * Math.sin(j * 0.34),
      -0.214 * Math.cos(j * 0.34),
      0.004,
      0.004,
      0.004,
    );
  // The scarf is wound diagonally. Its crossing folds have independent seams.
  const wool = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    roughness: 0.91,
    color: rust,
  });
  const cloth = new T.PlaneGeometry(1, 1, 96, 48);
  const { position } = cloth.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = (i % 97) / 96,
      v = Math.floor(i / 97) / 48,
      a = tau * u;
    const wave = Math.sin(a * 2 + v * 5);
    const fold =
      0.009 * Math.sin(Math.PI * 6 * v + wave) +
      0.004 * Math.sin(Math.PI * 13 * v + 2 * wave);
    const radius = 0.058 + 0.105 * Math.sin(v * 2.45) + fold;
    const x = radius * Math.sin(a);
    const y =
      0.604 - 0.145 * v + 0.014 * wave - 0.013 * Math.max(0, -Math.cos(a)) ** 3;
    const z = (radius * 0.87 + 0.008) * Math.cos(a) - 0.045 * v;
    position.setXYZ(i, x, y, z);
  }
  cloth.computeVertexNormals();
  const wrap = new T.Mesh(cloth, wool);
  torso.add(wrap);
  wrap.castShadow = true;
  // Retain a slim, fitted reel and leave clearance at both wrists.
  for (const { elbow, arm } of limbs) {
    for (const piece of batches.get(elbow)) piece.scale(0.88, 1, 0.88);
    for (const piece of batches.get(arm)) piece.scale(0.9, 1, 0.9);
  }
  // Fit the waist without changing the positions of shoulder or neck joints.
  for (const piece of batches.get(torso)) {
    const p = piece.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const y = p.getY(j),
        chest = T.MathUtils.smoothstep(y, 0.13, 0.47),
        hip = 1 - T.MathUtils.smoothstep(y, -0.09, 0.09);
      p.setX(j, p.getX(j) * (0.72 + 0.18 * chest + 0.11 * hip));
      p.setZ(j, p.getZ(j) * (0.78 + 0.12 * chest + 0.035 * hip));
    }
  }
  const skinMesh = bindEngineer(root, batches, limbs);
  skinMesh.material.map = wardrobe;
  const tails = [0, 1].map((i) => {
    const g = new T.PlaneGeometry(1, 1, 32, 24);
    const m = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        color: i ? 0x772522 : rust,
        side: T.DoubleSide,
      }),
    );
    m.frustumCulled = false;
    m.castShadow = true;
    torso.add(m);
    return g;
  });
  const skirts = [-1, 1].map((side) => {
    const panel = coatPanel(side, wardrobe);
    torso.add(panel.mesh);
    return panel;
  });
  const hook = joint(limbs[1].elbow, 0.07128, -0.293, -0.02112);
  let drift = 0,
    driftRate = 0,
    lean = 0;
  let stride = 0,
    gait = 0;
  function pose(t, dt, speed, fly, ready) {
    stride = T.MathUtils.damp(stride, speed, 12, dt);
    gait += dt * (7 + stride * 5);
    // A damped spring lets loose cloth lag behind starts and settle on landing.
    for (let remaining = dt; remaining > 0; remaining -= 0.012) {
      const h = Math.min(0.012, remaining);
      driftRate += ((stride + fly * 0.48 - drift) * 75 - 12 * driftRate) * h;
      drift += driftRate * h;
    }
    lean = T.MathUtils.damp(lean, speed - stride, 10, dt);

    const pull = fly ? Math.sin(fly * Math.PI) : 0;
    torso.position.y =
      0.94 + 0.004 * Math.sin(t * 2.7) + 0.007 * stride * Math.cos(gait * 2);
    // Lower the pelvis as the supporting leg reaches forward.
    const drop = 0.841 * (1 - Math.cos(Math.sin(gait) * stride * 0.46));
    torso.position.y -= drop;
    torso.rotation.x = -0.15 * stride - 0.19 * pull - lean * 0.24;
    torso.rotation.z = 0.032 * stride * Math.cos(gait);
    flask.rotation.z =
      -0.42 + 0.14 * stride * Math.sin(gait - 0.45) + 0.18 * pull;
    wrench.rotation.z =
      0.19 + 0.14 * stride * Math.sin(gait - 0.42) + 0.27 * pull;
    wrench.rotation.x = -0.24 - 0.27 * pull - 0.25 * stride;
    flask.rotation.x = -0.18 * stride * (1 + Math.cos(gait)) - 0.26 * pull;
    torso.rotation.y =
      0.12 * stride * Math.sin(gait) + 0.04 * Math.sin(t * 1.42);
    head.rotation.y = -torso.rotation.y * 0.73 + 0.086 * Math.sin(t * 1.06);
    head.rotation.x = 0.032 * Math.cos(t * 1.5) + pull * 0.16;
    animateHead(t, drift);
    limbs.forEach(({ hip, knee, foot, arm, elbow, hand }, i) => {
      const a = gait + i * Math.PI,
        drive = Math.sin(a) * stride;
      const bend = Math.max(0, Math.cos(a)) * stride;
      hip.rotation.z = (i ? 1 : -1) * (0.066 * (1 - stride));
      hip.position.y = 0.94 - drop;
      hip.rotation.x = drive * 0.46 + bend * 0.47 + pull * (i ? 0.84 : -0.24);
      knee.rotation.x = -bend * 1.14 - pull * (i ? 0.84 : 0.56);
      foot.rotation.y = (i ? -0.12 : 0.12) * (1 - stride);
      foot.rotation.x = 0.4 * bend - 0.46 * drive;
      arm.rotation.z =
        (i ? 1 : -1) * (0.268 + 0.016 * Math.cos(t * 2) + stride * 0.056);
      arm.rotation.x = -drive * 0.62 - 0.115 + Math.sin(t * 2.1) * 0.031;
      elbow.rotation.x = 0.29 + stride * 0.56 - 0.21 * drive;
      limbs[i].curl(
        i && ready
          ? 0.74 + pull * 0.25
          : 0.095 + 0.19 * stride + 0.04 * Math.sin(t * 1.7 + i),
      );
      hand.rotation.y = (i ? 1 : -1) * (0.52 - 0.34 * stride - 0.39 * pull);
      hand.rotation.x = 0.12 + 0.1 * drive;
      if (i && ready) {
        arm.rotation.z = 0.65;
        arm.rotation.x = 0.29 + pull * 1.42;
        elbow.rotation.x = 0.41 - pull * 0.21;
      }
    });
    skirts.forEach((panel, i) =>
      panel.update(t, drift, pull, stride, Math.sin(gait + i * Math.PI)),
    );
    tails.forEach((g, i) => {
      const p = g.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const f =
            ((k % 33) / 32) *
            (1 -
              0.127 *
                Math.pow((k % 33) / 32, 8) *
                Math.abs(Math.sin(17 * Math.floor(k / 33)))),
          b = Math.floor(k / 33) / 24 - 0.5;
        const wave = t * 4.8 - 7 * f + i * 0.82;
        p.setXYZ(
          k,
          -0.062 -
            f * (0.42 - i * 0.12) * (1 - 0.56 * drift) +
            0.038 * f * Math.sin(wave),
          0.56 +
            b * (0.108 - i * 0.026) -
            (0.26 + i * 0.08) * f +
            0.064 * f * Math.sin(wave) +
            0.032 * Math.sin(10 * b + wave) * f,
          0.095 + f * (0.3 + drift * 0.39) + 0.046 * Math.sin(6 * b + wave) * f,
        );
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
    });
  }
  return { root, pose, hook };
}
