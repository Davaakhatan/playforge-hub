import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Build the bind pose in character space. Geometry can move with the player
// between the platform and the interior without rebinding the skeleton.
export function bindEngineer(root, batches, limbs) {
  const bones = [];
  root.traverse((node) => {
    if (node.isBone) bones.push(node);
  });
  const blends = new Map();
  for (const { hip, knee, arm, elbow, hand } of limbs) {
    blends.set(hip, [knee, -0.433, -0.095]);
    blends.set(knee, [hip, 0, 0.095]);
    blends.set(arm, [arm.parent, 0.025, 0.1]);
    blends.set(elbow, [arm, 0, 0.065]);
    blends.set(hand, [elbow, 0, 0.048]);
  }
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  const pieces = [];
  for (const [bone, parts] of batches) {
    const g = mergeGeometries(parts);
    const position = g.getAttribute("position");
    const indices = new Uint16Array(4 * position.count),
      weights = new Float32Array(4 * position.count);
    const [adjacent, center, width] = blends.get(bone) || [bone, 0, 1];
    const a = bones.indexOf(bone),
      b = bones.indexOf(adjacent);
    for (let i = 0; i < position.count; i++) {
      const mix =
        a === b
          ? 0
          : T.MathUtils.smoothstep((position.getY(i) - center) / width, -1, 1);
      indices[4 * i] = a;
      indices[4 * i + 1] = b;
      weights[4 * i] = 1 - mix;
      weights[4 * i + 1] = mix;
    }
    g.setAttribute("skinIndex", new T.BufferAttribute(indices, 4));
    g.setAttribute("skinWeight", new T.BufferAttribute(weights, 4));
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, bone.matrixWorld));
    pieces.push(g);
  }
  const skin = new T.SkinnedMesh(
    mergeGeometries(pieces),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.71 }),
  );
  skin.material.userData.tailored = true;
  skin.castShadow = skin.receiveShadow = true;
  root.add(skin);
  skin.bind(new T.Skeleton(bones));
  // Cover raised arms and bent knees without updating bounds for every vertex.
  skin.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.53);
  return skin;
}

// Sculpt transverse profiles on a dense continuous surface with local
// displacement for the brow, orbital hollows, cheeks, philtrum and nose.
export function portrait() {
  const rows = [
    [0.003, 0.024, 0.029, -0.063],
    [0.018, 0.052, 0.054, -0.045],
    [0.047, 0.079, 0.078, -0.026],
    [0.081, 0.094, 0.096, -0.012],
    [0.107, 0.101, 0.103, -0.004],
    [0.131, 0.1, 0.098, 0],
    [0.15, 0.099, 0.105, 0],
    [0.19, 0.103, 0.11, 0],
    [0.228, 0.079, 0.081, 0],
    [0.258, 0.001, 0.001, 0.012],
  ];
  const outline = new T.CatmullRomCurve3(
    rows.map(([y, w]) => new T.Vector3(w, y, 0)),
  );
  const profile = new T.CatmullRomCurve3(
    rows.map(([, w, d, z]) => new T.Vector3(d, z, w)),
  );
  const g = new T.PlaneGeometry(1, 1, 80, 64);
  const p = g.attributes.position,
    colors = [];
  for (let i = 0; i < p.count; i++) {
    const t = 1 - Math.floor(i / 81) / 64,
      angle = ((i % 81) * Math.PI) / 40;
    const { x: w, y } = outline.getPoint(t),
      { x: d, y: z } = profile.getPoint(t);
    const x = Math.sin(angle) * w,
      u = Math.abs(x),
      front = Math.max(0, -Math.cos(angle));
    const bump = (a, b, c, e) =>
      Math.exp(-(((u - a) / c) ** 2 + ((y - b) / e) ** 2));
    const relief =
      0.009 * bump(0.055, 0.093, 0.028, 0.023) -
      0.007 * bump(0.043, 0.12, 0.026, 0.014) +
      0.005 * bump(0.043, 0.145, 0.035, 0.014) +
      0.013 * bump(0, 0.115, 0.011, 0.032) +
      0.022 * bump(0, 0.09, 0.014, 0.012) +
      0.008 * bump(0.014, 0.083, 0.009, 0.007) +
      0.005 * bump(0, 0.052, 0.027, 0.014) +
      0.004 * bump(0, 0.022, 0.026, 0.014);
    p.setXYZ(i, x, y, z + d * Math.cos(angle) - relief * front);
    const warm = bump(0.058, 0.087, 0.026, 0.024) * front;
    const fleck =
      Math.sin(i * i * 11.32) > 0.84 && y > 0.079 && y < 0.114 && u < 0.079
        ? 0.095 * front
        : 0;
    colors.push(
      1 - fleck,
      0.99 - 0.19 * warm - fleck,
      0.97 - 0.11 * warm - fleck,
    );
  }
  g.computeVertexNormals();
  g.userData.tint = colors;
  return g;
}
