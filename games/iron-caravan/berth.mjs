import panorama from "./rust-valley.webp";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Separate cutaway stage so the camera can see through the near carriage wall.
export function sleepingCar() {
  const room = new T.Group(),
    groups = new Map();
  const wood = 0x73361e,
    brass = 0xd1974b,
    iron = 0x262231,
    linen = 0xe5cea1,
    blue = 0x284957;
  const cube = new T.BoxGeometry();
  const sunset = new T.TextureLoader().load(panorama);
  sunset.colorSpace = T.SRGBColorSpace;
  const view = new T.MeshBasicMaterial({
    map: sunset,
    color: 0xa2acdc,
    toneMapped: false,
  });
  function slab(x, y, z, w, h, d, c, angle = 0) {
    const soft = (c === linen || c === blue) && h > 0.1;
    const base = soft
      ? new RoundedBoxGeometry(w, h, d, 4, h * 0.49)
      : cube.clone().scale(w, h, d);
    if (soft) {
      const pos = base.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const u = pos.getX(i),
          v = pos.getZ(i);
        const puff = (1 - ((u * 2) / w) ** 2) * (1 - ((v * 2) / d) ** 2);
        pos.setY(
          i,
          pos.getY(i) +
            puff * (w < 1 ? 0.094 : 0.025) +
            0.006 * Math.sin(22 * u + v * 5),
        );
      }
      base.computeVertexNormals();
    }
    base.rotateZ(angle).translate(x, y, z);
    const g = base.index ? base.toNonIndexed() : base;
    if (!groups.has(c)) groups.set(c, []);
    groups.get(c).push(g);
  }
  for (let i = 0; i < 25; i++)
    slab(0, 0, -2.4 + i * 0.2, 11, 0.14, 0.194, i % 2 ? wood : 0x884128);
  for (let i = -27; i <= 27; i++)
    slab(i * 0.2, 1.8, -2.44, 0.195, 3.6, 0.12, i % 3 ? wood : 0x8f4e33);
  for (let y of [0.25, 1.24, 3.42]) slab(0, y, -2.29, 11, 0.08, 0.12, brass);
  for (let x of [-5.4, 5.4]) slab(x, 1.75, 0, 0.18, 3.5, 4.8, wood);
  for (let x of [-3.8, 0, 3.8]) {
    slab(x, 2.15, -2.31, 2.22, 1.86, 0.17, iron);
    const pane = new T.PlaneGeometry(2.04, 1.65);
    const uv = pane.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        0.43 + x * 0.062 + uv.getX(i) * 0.126,
        0.402 + uv.getY(i) * 0.202,
      );
    const windowView = new T.Mesh(pane, view);
    windowView.position.set(x, 2.15, -2.16);
    room.add(windowView);
    for (let i of [-0.56, 0, 0.56])
      slab(x + i, 2.15, -2.1, 0.038, 1.68, 0.05, brass);
    slab(x, 2.35, -2.08, 2.05, 0.06, 0.06, brass);
    for (let s of [-1, 1]) {
      for (let i = 0; i < 4; i++)
        slab(
          x + s * (1.16 - i * 0.088),
          2.15,
          -2 + i * 0.02,
          0.109,
          2,
          0.08,
          i % 2 ? 0x913233 : 0x72202b,
          s * 0.075,
        );
      slab(x + 1.32 * s, 1.67, -1.86, 0.105, 3.34, 0.12, iron);
    }
    if (x)
      for (let y of [0.46, 1.99]) {
        slab(x, y, -1.28, 2.86, 0.13, 1.44, wood);
        slab(x, y + 0.13, -1.28, 2.78, 0.19, 1.39, linen);
        slab(x + 0.36, y + 0.26, -1.28, 2, 0.17, 1.41, blue);
        slab(x - 0.97, y + 0.32, -1.28, 0.61, 0.25, 1.21, linen);
        for (let i = 0; i < 6; i++)
          slab(
            x - 0.47 + i * 0.095,
            y + 0.35,
            -1.28,
            0.039,
            0.012,
            1.42,
            brass,
          );
        for (let s of [-1, 1])
          slab(x + 1.35 * s, y + 0.25, -0.59, 0.08, 1.49, 0.08, iron);
        slab(x, y, -0.56, 2.89, 0.064, 0.055, brass);
      }
  }
  for (let x of [-1.83, 1.83]) {
    slab(x, 2.95, -1.54, 0.05, 1.17, 0.05, brass);
    slab(x, 2.29, -1.54, 0.25, 0.39, 0.25, 0xffdf89);
    for (let y of [2.05, 2.53]) slab(x, y, -1.54, 0.36, 0.09, 0.36, brass);
    const glow = new T.PointLight(0xffad55, 5, 5);
    glow.position.set(x, 2.27, -1.21);
    room.add(glow);
  }
  slab(0, 0.08, 0.64, 9.8, 0.018, 1.63, 0x773032);
  for (let z of [-0.08, 0.04, 1.25, 1.37])
    slab(0, 0.096, z, 9.8, 0.007, 0.04, brass);
  for (let x of [-0.93, 0.93]) slab(x, 0.53, -1.55, 0.1, 1, 0.67, wood);
  slab(0, 1.06, -1.55, 2.44, 0.14, 1, wood);
  // Ledger, loose pages, inkwell and brass drawer pulls on the clue desk.
  for (const x of [-0.68, 0.68]) {
    slab(x, 0.94, -1.51, 0.81, 0.16, 0.79, wood);
    slab(x, 0.94, -1.095, 0.105, 0.036, 0.045, brass);
  }
  for (let i = 0; i < 4; i++)
    slab(
      -0.18 + i * 0.023,
      1.14 + i * 0.007,
      -1.41 + i * 0.01,
      0.45,
      0.006,
      0.41,
      linen,
    );
  for (let i = 0; i < 7; i++)
    slab(
      -0.11,
      1.169,
      -1.56 + i * 0.042,
      i === 6 ? 0.17 : 0.32,
      0.003,
      0.007,
      iron,
    );
  const ink = new T.Mesh(
    new T.LatheGeometry(
      [
        [0.076, 0],
        [0.09, 0.07],
        [0.084, 0.12],
        [0.046, 0.15],
        [0.049, 0.185],
      ].map((v) => new T.Vector2(...v)),
    ),
    new T.MeshStandardMaterial({ color: iron }),
  );
  ink.position.set(-0.74, 1.14, -1.44);
  room.add(ink);
  slab(-0.81, 1.42, -1.43, 0.019, 0.43, 0.019, brass, 0.36);
  for (let i = 0; i < 6; i++)
    slab(0.61, 1.17 + i * 0.075, -1.49, 0.65, 0.07, 0.56, i % 2 ? linen : blue);
  for (const [c, parts] of groups) {
    const mesh = new T.Mesh(
      mergeGeometries(parts),
      new T.MeshStandardMaterial({
        color: c,
        emissive: c === 0xffdf89 ? 0xffb64e : 0,
      }),
    );
    room.add(mesh);
  }
  const hatch = new T.Group();
  hatch.position.set(2.85, 0.12, 0.13);
  const panel = new T.Mesh(
    new T.BoxGeometry(1.45, 0.055, 1.13),
    new T.MeshStandardMaterial({ color: iron }),
  );
  panel.position.z = 0.565;
  hatch.add(panel);
  const ring = new T.Mesh(
    new T.TorusGeometry(0.14, 0.024, 8, 32),
    new T.MeshStandardMaterial({ color: brass }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 0.05, 0.85);
  hatch.add(ring);
  room.add(hatch, new T.HemisphereLight(0xffebd9, 0x826585, 1.6));
  const fill = new T.DirectionalLight(0xffdaab, 1.5);
  fill.position.set(-2, 4, 4);
  room.add(fill);
  return { room, hatch };
}
