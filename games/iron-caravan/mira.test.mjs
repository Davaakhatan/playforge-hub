import test from "node:test";
import assert from "node:assert/strict";
import { Scene, Box3, Vector3 } from "three";
import { createMira } from "./mira.mjs";

test("Mira stays grounded during a stride and raises the cable mount on launch", () => {
  const { root, pose, hook } = createMira(new Scene());
  const bounds = new Box3();
  for (let frame = 0; frame < 48; frame++) {
    pose(frame / 30, 1 / 30, 1, 0, false);
    bounds.setFromObject(root, true);
    const floor = bounds.min.y - root.position.y;
    assert.ok(Math.abs(floor) < 0.025, "boot clearance " + floor);
  }
  pose(2, 1, 0, 0, true);
  const start = hook.getWorldPosition(new Vector3());
  pose(3, 1, 0, 0.5, true);
  const raised = hook.getWorldPosition(new Vector3());
  assert.ok(raised.y > start.y + 0.25);
  assert.ok(raised.z < root.position.z);
});

test("Mira has a single skin with valid joint indices and normalized blend weights", () => {
  const { root } = createMira(new Scene());
  const skins = [];
  root.traverse((o) => {
    if (o.isSkinnedMesh) skins.push(o);
  });
  assert.equal(skins.length, 1);
  const [skin] = skins;
  const { skinIndex, skinWeight, position } = skin.geometry.attributes;
  assert.equal(position.count, skinWeight.count);
  assert.equal(position.count, skinIndex.count);
  const blended = new Set();
  for (let i = 0; i < position.count; i++) {
    let total = 0;
    for (let j = 0; j < 4; j++) {
      const bone = skinIndex.getComponent(i, j),
        weight = skinWeight.getComponent(i, j);
      assert.ok(bone < skin.skeleton.bones.length);
      assert.ok(weight >= 0 && weight <= 1);
      if (weight > 0 && weight < 1) blended.add(bone);
      total += weight;
    }
    assert.ok(Math.abs(1 - total) < 1e-6);
  }
  assert.ok(blended.size >= 10);
});

import { faceSurface } from "./portrait.mjs";
test("The face points outwards and samples only the portrait in the atlas", () => {
  const g = faceSurface();
  const { position, normal, uv } = g.attributes;
  let nose = 0;
  for (let i = 0; i < position.count; i++) {
    assert.ok(uv.getX(i) >= 0 && uv.getX(i) < 1 / 3);
    assert.ok(uv.getY(i) > 0.5 && uv.getY(i) <= 1);
    if (position.getZ(i) < position.getZ(nose)) nose = i;
  }
  assert.ok(normal.getZ(nose) < -0.8);
  assert.ok(Math.abs(position.getX(nose)) < 0.005);
  assert.ok(Math.abs(position.getY(nose) - 0.092) < 0.009);
});

test("The glove closes during launch and the two coat hems follow the stride", () => {
  const { root, pose } = createMira(new Scene());
  const finger = root.getObjectByName("Right finger 1");
  const short =
    root.getObjectByName("Short coat panel").geometry.attributes.position;
  const long =
    root.getObjectByName("Long coat panel").geometry.attributes.position;
  pose(0, 0.1, 0, 0, false);
  const rest = finger.rotation.z;
  const hem = short.count - 1;
  assert.ok(short.getY(hem) > long.getY(hem) + 0.1);
  // Each hem clears its own leading knee on alternating half strides.
  const restZ = [short.getZ(hem), long.getZ(hem)];
  let left = false,
    right = false;
  for (let frame = 1; frame <= 30; frame++) {
    pose(frame / 30, 1 / 30, 1, 0, false);
    const a = restZ[0] - short.getZ(hem),
      b = restZ[1] - long.getZ(hem);
    if (a > 0.09 && b < 0.02) right = true;
    if (b > 0.09 && a < 0.02) left = true;
  }
  assert.ok(left && right, "both coat panels must swing independently");
  pose(1, 0.12, 0, 0.5, true);
  assert.ok(Math.abs(finger.rotation.z) > Math.abs(rest) + 0.5);
  for (const panel of [short, long])
    assert.ok(panel.array.every(Number.isFinite));
});
