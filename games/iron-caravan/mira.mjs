import * as T from "three";
import { bindEngineer, portrait } from "./rig.mjs";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const V = T.Vector3,
  tau = Math.PI * 2;
const brass = 0xd49950,
  steel = 0x303038,
  coat = 0x6a5e42,
  trim = 0x93835b,
  saddle = 0x653721,
  hide = 0x3a201a,
  skin = 0xc3825a,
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
export function createMira(scene) {
  const root = joint(scene, 9, 4, 13),
    torso = joint(root, 0, 0.94, 0),
    head = joint(torso, 0, 0.593, -0.02);
  const batches = new Map(),
    limbs = [];
  function add(parent, color, g) {
    if (!batches.has(parent)) batches.set(parent, []);
    const tintMap = g.userData.tint,
      index = g.index;
    if (g.index) g = g.toNonIndexed();
    g.deleteAttribute("uv");
    const tint = new T.Color(color),
      rgb = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i);
    if (tintMap)
      for (let i = 0; i < rgb.length; i++)
        rgb[i] *= tintMap[3 * index.getX(Math.floor(i / 3)) + (i % 3)];
    g.setAttribute("color", new T.BufferAttribute(rgb, 3));
    const family = [coat, canvas, trim, rust, 0x70221e, 0x874130].includes(
      color,
    )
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
  function loft(p, c, rows, fold = 0) {
    const xyz = [],
      indices = [],
      n = 32;
    rows.forEach(([y, w, d, z = 0], i) => {
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n,
          f =
            1 +
            fold *
              (Math.sin(7 * a + i * 0.6) + 0.45 * Math.cos(11 * a - i * 0.8));
        xyz.push(Math.sin(a) * w * f, y, z + Math.cos(a) * d * f);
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
    add(p, c, g);
  }
  // A fitted field coat, wide shoulders, double leather belt and split riding skirt.
  loft(
    torso,
    coat,
    [
      [-0.16, 0.223, 0.173],
      [-0.06, 0.218, 0.173],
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
  );
  loft(torso, skin, [
    [0.51, 0.082, 0.078],
    [0.59, 0.062, 0.065],
    [0.683, 0.067, 0.067],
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
    const pouch = joint(torso, 0.184 * s, -0.016, 0.044);
    pouch.rotation.z = s * 0.12;
    box(pouch, hide, 0, 0, 0, 0.106, 0.157, 0.129);
    box(pouch, saddle, 0, 0.039, 0.052, 0.111, 0.075, 0.042);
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
  // Double belt and the small open-ended spanner hanging behind the right hip.
  loft(torso, hide, [
    [-0.042, 0.226, 0.18],
    [0.015, 0.209, 0.168],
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
  const wrench = joint(torso, 0.094, 0.01, 0.177);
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
    const pocket = joint(torso, s * 0.105, 0.338, -0.141);
    pocket.rotation.y = -s * 0.47;
    box(pocket, coat, 0, 0, 0, 0.086, 0.1, 0.018);
    box(pocket, trim, 0, 0.039, -0.011, 0.09, 0.03, 0.008);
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
  const flask = joint(torso, -0.143, 0.032, 0.146);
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
  // A sun rising over two rails, the Wayfarer insignia.
  for (let i = 0; i < 11; i++) {
    const a = (Math.PI * i) / 10;
    const x = -0.069 + 0.061 * Math.cos(a),
      y = 0.32 + 0.061 * Math.sin(a);
    box(torso, 0xd0ae76, x, y, 0.143 + x * 0.25, 0.017, 0.014, 0.008, a);
  }
  for (let s of [-1, 1])
    line(
      torso,
      0xd0ae76,
      0.005,
      [-0.069 + s * 0.016, 0.339, 0.145],
      [-0.069 + s * 0.046, 0.263, 0.137],
    );
  for (let i = 0; i < 3; i++)
    box(
      torso,
      0xcfa373,
      -0.069,
      0.28 + i * 0.021,
      0.141,
      0.074 - i * 0.012,
      0.008,
      0.008,
    );
  // Head: jaw, cheekbones, brow ridge, bridge of the nose and lips.
  add(head, skin, portrait());
  line(
    head,
    0x863f36,
    0.004,
    [-0.025, 0.054, -0.102],
    [-0.008, 0.057, -0.109],
    [0, 0.055, -0.109],
    [0.009, 0.057, -0.109],
    [0.025, 0.054, -0.102],
  );
  oval(head, 0xb96052, 0, 0.049, -0.106, 0.021, 0.005, 0.005);
  const eyes = [];
  for (const s of [-1, 1]) {
    line(
      head,
      0x824a38,
      0.002,
      [s * 0.006, 0.081, -0.117],
      [s * 0.011, 0.081, -0.119],
      [s * 0.014, 0.082, -0.116],
    );
    line(
      head,
      0xb57256,
      0.0015,
      [s * 0.026, 0.109, -0.101],
      [s * 0.04, 0.107, -0.095],
      [s * 0.058, 0.11, -0.084],
    );
    const eye = joint(head, s * 0.041, 0.118, -0.09);
    eye.rotation.y = -s * 0.37;
    eyes.push(eye);
    oval(eye, 0xffe3c7, 0, 0, -0.002, 0.019, 0.008, 0.006);
    oval(eye, 0x412419, 0, 0.001, -0.008, 0.008, 0.008, 0.002);
    oval(eye, 0x160f12, 0, 0.001, -0.01, 0.004, 0.006, 0.001);
    oval(eye, 0xffffff, -0.003, 0.004, -0.011, 0.002, 0.002, 0.001);
    line(
      eye,
      hair,
      0.0024,
      [-0.022, 0, -0.004],
      [0, 0.009, -0.009],
      [0.022, 0.002, -0.004],
    );
    line(
      head,
      0x41241b,
      0.0034,
      [s * 0.021, 0.14, -0.103],
      [s * 0.048, 0.147, -0.093],
      [s * 0.071, 0.14, -0.074],
    );
    oval(head, skin, s * 0.101, 0.096, 0, 0.014, 0.027, 0.017);
    oval(head, brass, s * 0.11, 0.072, -0.003, 0.006, 0.01, 0.006);
  }
  // Swept hair follows the crown into an asymmetric twisted knot.
  oval(head, hair, 0, 0.177, 0.034, 0.115, 0.102, 0.107);
  oval(head, hair, 0, 0.224, -0.006, 0.112, 0.068, 0.116);
  // Tapered fringe sweeps diagonally from the part to the temples.
  for (let side of [-1, 1])
    for (let i = 0; i < 16; i++) {
      const u = i / 15;
      line(
        head,
        shadesForFringe(i),
        0.006,
        [0.031, 0.217 + 0.054 * u, -0.103 + 0.069 * u],
        [side * 0.042, 0.196 + 0.072 * u, -0.108 + 0.056 * u],
        [side * 0.084, 0.174 + 0.063 * u, -0.082 + 0.03 * u],
        [side * 0.107, 0.145 + 0.05 * u, -0.034],
        [side * 0.106, 0.116, 0.018],
      );
    }
  function shadesForFringe(i) {
    return [0x321e19, 0x35221f, 0x231313, 0x422720][i % 4];
  }

  oval(head, hair, 0, 0.116, 0.081, 0.096, 0.092, 0.056);
  const shades = [0x321e1b, 0x42271e, 0x251718, 0x503027, 0x28191a];
  for (let s of [-1, 1]) {
    for (let j = 0; j < 14; j++) {
      const f = j / 13;
      line(
        head,
        shades[j % 5],
        0.007,
        [-0.031, 0.209 + f * 0.043, -0.083 + f * 0.071],
        [s * (0.094 - 0.04 * f), 0.184 + f * 0.076, -0.053 + f * 0.07],
        [s * (0.113 - 0.029 * f), 0.129 + f * 0.091, 0.025 + f * 0.05],
        [s * 0.071, 0.084 + f * 0.079, 0.114],
        [0.002, 0.086, 0.145],
      );
    }
    for (let j = 0; j < 3; j++)
      line(
        head,
        shades[j],
        0.0038,
        [s * 0.074, 0.199, -0.073],
        [s * (0.099 + j * 0.006), 0.14, -0.041],
        [s * 0.092, 0.076, -0.044],
        [s * (0.089 + j * 0.007), 0.023, -0.021],
      );
  }
  // Loose curls at the nape and temples break the silhouette of the tied hair.
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const h = 0.015 + 0.015 * Math.sin(3.6 * i + s);
      line(
        head,
        shades[i % 5],
        0.0008 + i * 0.00015,
        [s * 0.057, 0.257, 0.014],
        [s * (0.106 + h * 0.29), 0.211, -0.052 + h],
        [s * (0.098 + 0.013 * Math.cos(i)), 0.147, -0.077 + h],
        [s * (0.103 + 0.013 * Math.sin(i)), 0.108, -0.048 + h],
        [s * (0.107 - 0.002 * i), 0.066 - h, -0.074 + h],
        [s * (0.102 + 0.014 * Math.cos(i)), 0.039 - h, -0.047 + h],
      );
      line(
        head,
        shades[i % 5],
        0.0012,
        [-0.026, 0.135, 0.19],
        [s * 0.072, 0.077, 0.188 + h],
        [s * (0.073 + 0.019 * Math.cos(i)), 0.028, 0.156 + h],
        [s * (0.05 + 0.017 * Math.sin(i)), -0.007 - h, 0.183 + h],
        [s * 0.077, -0.014 - h, 0.196 + h],
      );
    }
  // Overlapping sweeps above the ear, from the side part to the bun.
  for (const s of [-1, 1])
    for (let i = 0; i < 17; i++) {
      const f = i / 16;
      line(
        head,
        shades[i % 5],
        0.0043,
        [s * 0.042, 0.245 + 0.035 * f, -0.075 + 0.052 * f],
        [s * (0.109 - 0.04 * f), 0.19 + 0.078 * f, -0.039],
        [s * (0.116 - 0.035 * f), 0.168 + 0.089 * f, 0.033],
        [s * (0.092 - 0.034 * f), 0.135 + 0.069 * f, 0.106],
        [s * 0.031, 0.11, 0.16],
      );
    }
  // Raised locks wrap around the crown and converge at the hair pin.
  for (let i = -12; i <= 12; i++) {
    const u = i / 12;
    const curve = [];
    for (let j = 0; j <= 10; j++) {
      const a = -0.26 + j * 0.348;
      const f =
        u * 0.78 +
        0.17 * Math.sin(a * 2 + u + 0.5) +
        0.026 * Math.cos(i * 13 + a * 3);
      const k = Math.sqrt(1 - f * f);
      curve.push([
        f * 0.111,
        0.222 + (0.071 + 0.004 * Math.cos(i * 4)) * k * Math.sin(a),
        -0.005 - 0.119 * k * Math.cos(a),
      ]);
    }
    curve.push(
      [u * 0.082, 0.161, 0.129 - 0.035 * u * u],
      [u * 0.043, 0.111, 0.143],
    );
    line(head, shades[(i + 12) % 5], 0.0022, ...curve);
  }
  oval(head, hair, -0.017, 0.096, 0.144, 0.081, 0.066, 0.067);
  for (let i = 0; i < 21; i++) {
    const a = (tau * i) / 21;
    line(
      head,
      shades[i % 5],
      0.009,
      ...[0, 0.33, 0.67, 1].map((f) => [
        -0.017 + Math.cos(a + f) * 0.077 * (1 - f * 0.68),
        0.096 + Math.sin(a + f) * 0.066 * (1 - f * 0.68),
        0.127 + 0.084 * Math.sin(f * 1.65),
      ]),
    );
  }
  line(head, brass, 0.004, [-0.116, 0.068, 0.172], [0.084, 0.132, 0.176]);
  oval(head, brass, 0.085, 0.132, 0.176, 0.012, 0.012, 0.013);
  for (let i = 0; i < 5; i++)
    line(
      head,
      shades[i],
      0.004,
      [-0.032, 0.094, 0.157],
      [-0.083, 0.034, 0.172 + i * 0.006],
      [-0.132, -0.011, 0.175 + i * 0.008],
      [-0.152 - i * 0.008, -0.058, 0.193],
    );

  for (const s of [-1, 1]) {
    const hip = joint(root, s * 0.093, 0.94, 0),
      knee = joint(hip, 0, -0.433, 0),
      foot = joint(knee, 0, -0.408, 0);
    const arm = joint(torso, s * 0.201, 0.469, 0),
      elbow = joint(arm, 0, -0.31, 0),
      hand = joint(elbow, 0, -0.256, 0);
    limbs.push({ hip, knee, foot, arm, elbow, hand });
    loft(
      hip,
      canvas,
      [
        [-0.484, 0.058, 0.061],
        [-0.431, 0.072, 0.075],
        [-0.394, 0.069, 0.07],
        [-0.378, 0.075, 0.077],
        [-0.34, 0.07, 0.08],
        [-0.2, 0.092, 0.109],
        [-0.103, 0.094, 0.106],
        [0.018, 0.089, 0.11],
      ],
      0.025,
    );
    loft(hip, hide, [
      [-0.303, 0.086, 0.101],
      [-0.268, 0.087, 0.102],
    ]);
    if (s === 1) {
      box(hip, hide, 0.086, -0.262, 0.008, 0.048, 0.214, 0.119);
      for (const y of [-0.199, -0.296]) {
        box(hip, saddle, 0.111, y, 0.008, 0.013, 0.03, 0.131);
        oval(hip, brass, 0.119, y, 0.008, 0.004, 0.005, 0.005);
      }
    }
    loft(
      knee,
      canvas,
      [
        [-0.38, 0.052, 0.057],
        [-0.24, 0.072, 0.076, 0.016],
        [-0.145, 0.078, 0.084, 0.016],
        [-0.093, 0.069, 0.069],
        [-0.074, 0.081, 0.08],
        [0.018, 0.063, 0.069],
      ],
      0.032,
    );
    loft(knee, hide, [
      [-0.429, 0.061, 0.067],
      [-0.349, 0.061, 0.071],
      [-0.28, 0.07, 0.077, 0.014],
      [-0.168, 0.084, 0.094, 0.014],
    ]);
    for (const y of [-0.354, -0.201]) {
      let r = y < -0.3 ? 0.066 : 0.086;
      loft(knee, saddle, [
        [y, r, r + 0.012, 0.009],
        [y + 0.029, r, r + 0.012, 0.009],
      ]);
      box(knee, brass, s * r, y + 0.013, 0.018, 0.009, 0.023, 0.031);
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
    box(foot, 0x20171a, 0, -0.079, -0.059, 0.144, 0.04, 0.267);
    oval(foot, hide, 0, -0.034, -0.064, 0.073, 0.057, 0.137);
    oval(foot, saddle, 0, -0.027, -0.13, 0.069, 0.04, 0.069);
    loft(
      arm,
      coat,
      [
        [-0.287, 0.067, 0.073],
        [-0.24, 0.082, 0.083],
        [-0.206, 0.075, 0.078],
        [-0.178, 0.087, 0.091],
        [-0.146, 0.08, 0.078],
        [-0.091, 0.088, 0.09],
        [-0.068, 0.081, 0.082],
        [-0.027, 0.092, 0.092],
        [0.022, 0.081, 0.086],
        [0.052, 0.058, 0.077],
        [0.07, 0.021, 0.035],
      ],
      0.039,
    );
    loft(
      arm,
      trim,
      [
        [-0.287, 0.077, 0.078],
        [-0.272, 0.09, 0.086],
        [-0.248, 0.087, 0.088],
        [-0.228, 0.078, 0.081],
      ],
      0.026,
    );
    oval(elbow, skin, 0, 0, 0, 0.061, 0.064, 0.064);
    loft(elbow, skin, [
      [-0.27, 0.037, 0.041],
      [-0.178, 0.043, 0.045],
      [-0.08, 0.059, 0.061],
      [0.011, 0.057, 0.058],
    ]);
    loft(elbow, hide, [
      [-0.269, 0.05, 0.051],
      [-0.219, 0.054, 0.056],
    ]);
    oval(hand, hide, 0, -0.047, 0, 0.038, 0.069, 0.053);
    for (let j = 0; j < 4; j++) {
      let z = -0.035 + j * 0.023;
      line(
        hand,
        skin,
        0.011,
        [0, -0.072, z],
        [0, -0.111, z],
        [-s * 0.016, -0.126 + Math.abs(j - 1) * 0.007, z],
        [-s * 0.029, -0.125, z],
      );
      oval(hand, hide, 0, -0.088, z, 0.014, 0.021, 0.012);
      oval(hand, saddle, s * 0.027, -0.072, z, 0.011, 0.013, 0.011);
    }
    line(
      hand,
      saddle,
      0.016,
      [-s * 0.009, -0.026, -0.036],
      [-s * 0.029, -0.057, -0.055],
      [-s * 0.041, -0.077, -0.051],
    );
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
  for (let j = 0; j < 3; j++) {
    const y = 0.505 + j * 0.025,
      r = 0.151 - j * 0.014;
    loft(
      torso,
      [0x70221e, rust, 0x874130][j],
      [
        [y, r, 0.114],
        [y + 0.017, r + 0.008, 0.132],
        [y + 0.044, r - 0.022, 0.109],
      ],
      0.047,
    );
  }
  bindEngineer(root, batches, limbs);
  const tails = [0, 1].map((i) => {
    const g = new T.PlaneGeometry(1, 1, 18, 4);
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
    const g = new T.PlaneGeometry(1, 1, 9, 11);
    const m = new T.Mesh(
      g,
      new T.MeshStandardMaterial({ color: coat, side: T.DoubleSide }),
    );
    m.frustumCulled = false;
    m.castShadow = true;
    torso.add(m);
    return g;
  });
  const hook = joint(limbs[1].elbow, 0.081, -0.293, -0.024);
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
    for (const eye of eyes)
      eye.scale.y = 0.09 + 0.91 * Math.min(1, Math.abs((t % 3.9) - 2.4) * 17);
    limbs.forEach(({ hip, knee, foot, arm, elbow, hand }, i) => {
      const a = gait + i * Math.PI,
        drive = Math.sin(a) * stride;
      const bend = Math.max(0, Math.cos(a)) * stride;
      hip.position.y = 0.94 - drop;
      hip.rotation.x = drive * 0.46 + bend * 0.47 + pull * (i ? 0.84 : -0.24);
      knee.rotation.x = -bend * 1.14 - pull * (i ? 0.84 : 0.56);
      foot.rotation.x = 0.4 * bend - 0.46 * drive;
      arm.rotation.z =
        (i ? 1 : -1) * (0.173 + 0.042 * Math.cos(t * 2) + stride * 0.056);
      arm.rotation.x = -drive * 0.62 - 0.115 + Math.sin(t * 2.1) * 0.031;
      elbow.rotation.x = 0.29 + stride * 0.56 - 0.21 * drive;
      hand.rotation.x = 0.12 + 0.1 * drive;
      if (i && ready) {
        arm.rotation.z = 0.65;
        arm.rotation.x = 0.29 + pull * 1.42;
        elbow.rotation.x = 0.41 - pull * 0.21;
      }
    });
    skirts.forEach((g, i) => {
      const pos = g.attributes.position,
        side = i ? 1 : -1;
      for (let j = 0; j < pos.count; j++) {
        const u = (j % 10) / 9,
          v = Math.floor(j / 10) / 11;
        const flare =
          v *
          v *
          (0.055 + 0.045 * Math.sin(t * 4 + i) + 0.15 * drift + 0.135 * pull);
        const a = u * 1.58;
        pos.setXYZ(
          j,
          side * ((0.199 + 0.023 * v) * Math.sin(a) + 0.012 * v),
          0.036 - v * (0.415 - 0.108 * u + 0.015 * Math.sin(u * 4)),
          (0.144 + 0.028 * v) * Math.cos(a) +
            flare +
            0.014 * Math.sin(11 * u + v * 3 + t * 2) * v,
        );
      }
      pos.needsUpdate = true;
      g.computeVertexNormals();
    });
    tails.forEach((g, i) => {
      const p = g.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const f =
            ((k % 19) / 18) *
            (1 -
              0.076 * Math.pow((k % 19) / 18, 8) * Math.abs(Math.sin(17 * k))),
          b = Math.floor(k / 19) / 4 - 0.5;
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
