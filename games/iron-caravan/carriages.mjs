import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const brass = 0xb67639,
  iron = 0x37343a,
  oak = 0x854929;
const V = T.Vector3;
export function carriages(scene, box, rod) {
  const ribs = [],
    roofs = [],
    leaves = [],
    colors = [];
  function batch(parts, material, shadow = true) {
    const mesh = new T.Mesh(mergeGeometries(parts), material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  const glass = new T.MeshPhongMaterial({
    color: 0x93d6d3,
    specular: 0xffefd3,
    shininess: 72,
    opacity: 0.28,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  });
  for (let i = 0; i < 5; i++) {
    const x = -8 * (i + 1),
      h = [0.78, 0.94, 1.38, 0.88, 0.67][i];
    const arc = (dx, t) =>
      new V(x + dx, 4.1 + h * Math.sin(t), 1.67 * Math.cos(t));
    const roof = new T.PlaneGeometry(7.91, 1, 1, 32);
    const pos = roof.attributes.position;
    for (let k = 0; k < pos.count; k++)
      pos.setXYZ(
        k,
        ...arc(pos.getX(k), (Math.floor(k / 2) * Math.PI) / 32).toArray(),
      );
    roof.computeVertexNormals();
    if (i === 2) batch([roof], glass, false);
    else roofs.push(roof);
    for (let j = -4; j <= 4; j++) {
      const path = new T.CatmullRomCurve3(
        Array.from({ length: 17 }, (_, k) => arc(j * 0.98, (k * Math.PI) / 16)),
      );
      ribs.push(
        new T.TubeGeometry(path, 32, Math.abs(j) === 4 ? 0.065 : 0.033, 8),
      );
    }
    for (let side of [-1, 1]) {
      box(x + side * 3.8, 2.68, 0, 0.13, 2.8, 3.24, oak);
      box(x + side * 3.8, 2.74, 1.61, 0.29, 2.85, 0.17, iron);
      for (let y of [1.45, 2.58, 3.93])
        box(x + side * 3.8, y, 1.71, 0.33, 0.1, 0.06, brass);
    }
    if (i === 0 || i === 1 || i === 3) {
      for (const dx of i === 0 ? [-2.5, 2.5] : [-2, 0, 2]) {
        const top = 4.1 + h + (i === 0 ? 0.78 : 0.28);
        rod(x + dx, top - 0.45, 0, 0.18, 0.9, iron);
        rod(x + dx, top - 0.14, 0, 0.2, 0.07, brass);
        rod(x + dx, top, 0, 0.31, 0.08, iron);
        rod(x + dx, top + 0.05, 0, 0.24, 0.035, brass);
      }
    }
  }
  // The observatory dome sits inside a raised circular bearing.
  rod(-40, 4.7, 0, 1.31, 0.4, iron);
  rod(-40, 4.92, 0, 1.36, 0.09, brass);
  roofs.push(
    new T.SphereGeometry(
      1.25,
      48,
      24,
      0,
      Math.PI * 2,
      0,
      Math.PI / 2,
    ).translate(-40, 4.95, 0),
  );
  for (const dx of [-0.22, 0.22])
    ribs.push(
      new T.TorusGeometry(1.24, 0.04, 8, 36, Math.PI)
        .rotateY(Math.PI / 2)
        .translate(-40 + dx, 4.96, 0),
    );
  // Brass pulley and service bench inside the open hatch.
  box(-8, 4.09, 1.71, 3.42, 0.48, 0.16, iron);
  box(-8, 2.06, 0.9, 2.85, 0.14, 1, oak);
  for (const x of [-9.27, -6.73])
    for (const z of [0.55, 1.23]) rod(x, 1.65, z, 0.069, 0.75, iron);
  for (const y of [2.42, 2.94, 3.46]) {
    box(-8, y, -0.28, 2.92, 0.063, 0.55, oak);
    for (let k = 0; k < 8; k++) {
      const h = 0.16 + 0.13 * Math.sin(k * 7 + y * 3) ** 2;
      rod(
        -9.19 + k * 0.34,
        y + 0.03 + h / 2,
        -0.19,
        0.108,
        h,
        k % 3 ? iron : brass,
      );
      rod(-9.19 + k * 0.34, y + 0.04 + h, -0.19, 0.115, 0.034, brass);
    }
  }
  rod(-7.1, 3.85, 1.18, 0.019, 0.59, iron);
  rod(-7.1, 3.56, 1.18, 0.22, 0.07, brass);
  rod(-7.1, 3.44, 1.18, 0.104, 0.2, 0xffcc76);
  const lamp = new T.PointLight(0xffb75b, 3.4, 3);
  lamp.position.set(-7.1, 3.36, 1.18);
  scene.add(lamp);
  ribs.push(
    new T.TorusGeometry(0.33, 0.046, 10, 36).translate(-8.86, 3.16, 1.11),
  );
  for (let i = 0; i < 3; i++)
    box(-8.86, 3.16, 1.11, 0.66, 0.037, 0.047, iron, null, (i * Math.PI) / 3);
  for (let dx of [-0.33, 0.33]) rod(-8.86 + dx, 2.93, 1.11, 0.018, 1.61, iron);
  // Arched, folded blades grow in staggered rows under the glass.
  for (const z of [-0.55, 0.91]) {
    box(-24, 1.77, z, 7.3, 0.88, 0.78, oak);
    box(-24, 2.18, z, 7.4, 0.1, 0.85, brass);
    for (let k = 0; k < 19; k++) {
      const x = -27.24 + k * 0.36,
        height = 1.21 + 0.51 * Math.sin(k * 9 + z) + (0.91 - z) * 0.47;
      rod(x, 2.2 + height / 2, z, 0.018, height, 0x578039);
      for (let j = 0; j < 14; j++) {
        const angle = j * 2.4 + k,
          dir = new V(Math.cos(angle), 0, Math.sin(angle)),
          cross = new V(-dir.z, 0, dir.x);
        const base = new V(x, 2.22 + (j * height) / 14, z);
        const color = new T.Color(j % 3 ? 0x5a802d : 0x99ae47);
        const point = (t, w) =>
          base
            .clone()
            .addScaledVector(dir, t * 0.39)
            .addScaledVector(cross, w * 0.106 * Math.sin(t * Math.PI))
            .add(
              new V(
                0,
                0.31 * t -
                  0.21 * t * t -
                  0.05 * Math.abs(w) * Math.sin(t * Math.PI),
                0,
              ),
            );
        for (let n = 0; n < 4; n++)
          for (let w of [-1, 1]) {
            let a = n / 4,
              b = (n + 1) / 4;
            for (let v of [
              point(a, 0),
              point(a, w),
              point(b, w),
              point(a, 0),
              point(b, w),
              point(b, 0),
            ]) {
              leaves.push(v.x, v.y, v.z);
              colors.push(color.r, color.g, color.b);
            }
          }
      }
    }
  }
  const foliage = new T.BufferGeometry();
  foliage.setAttribute("position", new T.Float32BufferAttribute(leaves, 3));
  foliage.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  foliage.computeVertexNormals();
  batch(
    [foliage],
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  batch(
    ribs,
    new T.MeshStandardMaterial({
      color: brass,
      metalness: 0.43,
      roughness: 0.37,
    }),
  );
  batch(
    roofs,
    new T.MeshStandardMaterial({
      color: 0x435459,
      metalness: 0.36,
      roughness: 0.51,
      side: T.DoubleSide,
    }),
  );
}
