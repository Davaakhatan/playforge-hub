// Detail layer over the original Blender mesh. Units and axis match wayfarer.py.
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const tau = Math.PI * 2;
export function locomotive(scene) {
  const brass = 0xc89450,
    iron = 0x393841,
    black = 0x201e24,
    copper = 0x985136;
  const groups = new Map();
  function add(g, c) {
    if (!groups.has(c)) groups.set(c, []);
    groups.get(c).push(g);
  }
  function tube(c, r, ...points) {
    const curve = new T.CatmullRomCurve3(
      points.map((p) => new T.Vector3(...p)),
    );
    add(
      new T.TubeGeometry(
        curve,
        points.length === 2 ? 1 : points.length * 4,
        r,
        8,
        false,
      ),
      c,
    );
  }
  function collar(c, x, r, t, y = 2.75, z = 0) {
    add(
      new T.TorusGeometry(r, t, 8, 48).rotateY(Math.PI / 2).translate(x, y, z),
      c,
    );
  }
  function panel(c, x, y, z, w, h, d) {
    add(new T.BoxGeometry(w, h, d).translate(x, y, z), c);
  }
  function bolt(c, x, y, z, r = 0.032) {
    add(new T.SphereGeometry(r, 6, 4).translate(x, y, z), c);
  }
  // The smokebox nose carries a brass lens guard.
  for (const [x, r] of [
    [3.94, 1.05],
    [4.13, 0.89],
    [4.31, 0.55],
    [4.48, 0.404],
  ])
    collar(brass, x, r, 0.025);
  for (let i = -2; i <= 2; i++) {
    const k = i * 0.131,
      b = Math.sqrt(0.395 ** 2 - k * k);
    tube(iron, 0.013, [4.502, 2.75 + k, -b], [4.502, 2.75 + k, b]);
    tube(iron, 0.014, [4.502, 2.75 - b, k], [4.502, 2.75 + b, k]);
  }
  for (let x of [-1.52, 0.4, 2.3, 3.47]) {
    for (let dx of [-0.066, 0.066]) collar(black, x + dx, 1.141, 0.022);
    for (let i = 0; i < 30; i++) {
      const a = (i * tau) / 30;
      bolt(brass, x, 2.75 + 1.178 * Math.sin(a), 1.178 * Math.cos(a), 0.04);
    }
  }
  for (let s of [-1, 1]) {
    // Two high return pipes enter the cab beside the boiler, with brass clamps.
    for (let j = 0; j < 2; j++) {
      const z = s * (0.77 + j * 0.125),
        y = 3.71 - j * 0.12;
      tube(
        j ? copper : iron,
        0.054,
        [-1.8, y, z],
        [1, y, z],
        [3.24, y, z],
        [3.58, y - 0.08, z],
        [3.67, y - 0.31, z],
        [3.67, 2.4, z * 1.37],
        [3.42, 2.16, z * 1.42],
        [3.08, 2.15, z * 1.42],
      );
      for (let x of [-1.23, -0.62, 0.02, 0.83, 1.59, 2.61, 3.25])
        collar(brass, x, 0.067, 0.016, y, z);
    }
    tube(
      brass,
      0.027,
      [-1.79, 3.34, 1.13 * s],
      [2.95, 3.34, 1.13 * s],
      [3.45, 3.3, 1.13 * s],
      [3.64, 3.04, 1.13 * s],
    );
    for (let i = 0; i < 13; i++) {
      let x = -1.52 + i * 0.4;
      tube(iron, 0.028, [x, 3.34, 1.13 * s], [x, 3.34, 0.89 * s]);
      bolt(brass, x, 3.34, 1.145 * s);
    }
    // Running boards, air reservoirs and service steps.
    panel(black, 0.85, 1.47, 1.43 * s, 5.48, 0.1, 0.32);
    for (let x of [-1.1, 2.42]) {
      tube(iron, 0.195, [x - 0.65, 1.82, s * 1.41], [x + 0.65, 1.82, s * 1.41]);
      for (let dx of [-0.61, -0.4, 0.4, 0.61])
        collar(brass, x + dx, 0.198, 0.021, 1.82, s * 1.41);
    }
    for (let x of [-3.87, -2.04]) {
      panel(iron, x, 2.81, s * 1.397, 0.093, 2.92, 0.107);
      for (let y = 1.49; y < 4.2; y += 0.22) bolt(brass, x, y, 1.46 * s);
    }
    for (let x of [-3.25, -2.45]) {
      for (let dx of [-0.34, 0, 0.34])
        panel(black, x + dx, 3.45, 1.467 * s, 0.034, 0.93, 0.045);
      panel(black, x, 3.58, 1.468 * s, 0.7, 0.038, 0.045);
    }
    for (let y of [2.9, 3.97, 4.15])
      panel(brass, -2.85, y, 1.446 * s, 2.11, 0.048, 0.06);
    for (let x of [-3.75, -3.14])
      tube(
        brass,
        0.031,
        [x, 0.6, s * 1.57],
        [x, 2.64, s * 1.57],
        [x, 2.83, s * 1.4],
      );
    for (let y = 0.63; y < 1.5; y += 0.24)
      panel(iron, -3.45, y, 1.56 * s, 0.63, 0.066, 0.29);
    for (let i = 0; i < 6; i++)
      panel(black, -2.53, 1.89 + i * 0.102, s * 1.411, 0.66, 0.062, 0.11);
  }
  for (let i = 0; i < 18; i++) {
    const a = (i * tau) / 18,
      x = 2.45 + 0.35 * Math.cos(a),
      z = 0.35 * Math.sin(a);
    tube(iron, 0.019, [x, 3.97, z], [x, 4.35, z]);
  }
  // Recessed brass boiler badge with a cog and foreshortened tracks.
  for (const side of [-1, 1]) {
    const z = side * 1.166;
    const arc = [];
    for (let j = 0; j <= 14; j++) {
      const a = (j * Math.PI) / 14;
      const x = 1.35 + 0.256 * Math.cos(a),
        y = 3.01 + 0.214 * Math.sin(a);
      arc.push([x, y, z]);
      if (j % 2 === 0) panel(brass, x, y, z, 0.046, 0.066, 0.026);
    }
    tube(brass, 0.017, ...arc);
    for (const sign of [-1, 1])
      tube(
        brass,
        0.009,
        [1.35 + 0.036 * sign, 3.17, z],
        [1.35 + 0.113 * sign, 3.006, z],
      );
    for (let i = 0; i < 3; i++)
      panel(brass, 1.35, 3.03 + 0.045 * i, z, 0.19 - i * 0.033, 0.012, 0.02);
    // Copper bypass, wheel handle and a perforated catwalk.
    for (const y of [1.73, 1.97]) {
      tube(
        copper,
        0.041,
        [-0.68, y, 1.47 * side],
        [0.11, y, 1.47 * side],
        [0.27, y + 0.08, 1.47 * side],
        [1.72, y + 0.08, 1.47 * side],
      );
      for (let x of [-0.34, 0.42, 1.33])
        collar(brass, x, 0.049, 0.014, y + (x > 0 ? 0.08 : 0), 1.47 * side);
    }
    tube(iron, 0.043, [0.53, 2.05, 1.44 * side], [0.53, 2.05, 1.67 * side]);
    add(
      new T.TorusGeometry(0.176, 0.022, 8, 28).translate(
        0.53,
        2.05,
        1.68 * side,
      ),
      copper,
    );
    for (let j = 0; j < 3; j++)
      add(
        new T.BoxGeometry(0.34, 0.023, 0.023)
          .rotateZ((j * Math.PI) / 3)
          .translate(0.53, 2.05, 1.68 * side),
        brass,
      );
    bolt(brass, 0.53, 2.05, 1.68 * side, 0.052);
    for (let i = 0; i < 58; i++)
      panel(iron, -1.82 + i * 0.092, 1.531, 1.48 * side, 0.039, 0.024, 0.204);
    // Guard rails wrap around the lower signal lanterns.
    tube(
      iron,
      0.035,
      [3.52, 1.55, 1.42 * side],
      [3.8, 2.04, 1.42 * side],
      [4.46, 2.04, 1.42 * side],
      [4.56, 1.52, 1.42 * side],
    );
    for (const x of [3.88, 4.32])
      tube(brass, 0.018, [x, 1.53, 1.42 * side], [x, 2.03, 1.42 * side]);
  }
  // Flanged sheave at the real cable endpoint.
  for (const z of [1.77, 1.91])
    add(new T.TorusGeometry(0.23, 0.035, 8, 32).translate(-6, 4.5, z), brass);
  for (let i = 0; i < 4; i++)
    add(
      new T.BoxGeometry(0.46, 0.037, 0.13)
        .rotateZ((i * Math.PI) / 4)
        .translate(-6, 4.5, 1.84),
      iron,
    );
  bolt(brass, -6, 4.5, 1.96, 0.077);
  for (const dx of [-0.17, 0.17])
    tube(iron, 0.04, [-6 + dx, 4.12, 1.67], [-6, 4.5, 1.7]);
  for (const [c, parts] of groups) {
    const material = new T.MeshStandardMaterial({
      color: c,
      roughness: c === brass ? 0.36 : 0.59,
      metalness: 0.42,
    });
    const mesh = new T.Mesh(mergeGeometries(parts), material);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
}
