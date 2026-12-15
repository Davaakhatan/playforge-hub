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
