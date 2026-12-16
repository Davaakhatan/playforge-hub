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
