import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { hero, animateHero, kest, arch, stone } from "./art.mjs";
import { island, tree, surface } from "./sculpt.mjs";
function valid(group) {
  group.updateMatrixWorld(true);
  let triangles = 0;
  group.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    assert.ok(p?.count);
    assert.ok(Array.from(p.array).every(Number.isFinite));
    assert.ok(Array.from(o.matrixWorld.elements).every(Number.isFinite));
    assert.ok(o.geometry.attributes.normal);
    triangles += (o.geometry.index?.count || p.count) / 3;
  });
  assert.ok(triangles > 0);
  return triangles;
}
test("courier model has ground clearance, human silhouette and animated joints", () => {
  const g = hero();
  valid(g);
  const b = new T.Box3().setFromObject(g),
    size = b.getSize(new T.Vector3());
  assert.ok(b.min.y >= 0, `model penetrates floor at ${b.min.y}`);
  assert.ok(size.y > 2 && size.y < 2.6);
  assert.ok(size.x < size.y);
  const initial = g.userData.knees.map((k) => k.rotation.x);
  animateHero(g, 0.7, 1, 0.4, true);
  valid(g);
  assert.notDeepEqual(
    g.userData.knees.map((k) => k.rotation.x),
    initial,
  );
  assert.ok(g.userData.head && g.userData.elbows.length === 2);
});
test("guardian variants and companion remain valid through animation", () => {
  for (const type of ["melee", "ranged", "warden", "boss"]) {
    const g = hero(true, ["warden", "boss"].includes(type), type);
    for (const t of [0, 0.25, 1, 2]) {
      animateHero(g, t, 1, 0.5);
      valid(g);
    }
  }
  const drone = kest();
  valid(drone);
  assert.notEqual(drone.userData.wingL, drone.userData.wingR);
});
test("island cap faces upward and decorative boundary covers the walkable radius", () => {
  const g = new T.Group();
  island(g, 12, 31, stone, stone);
  valid(g);
  const cap = g.children.at(-1),
    p = cap.geometry.attributes.position,
    n = cap.geometry.attributes.normal;
  for (let i = 1; i < p.count; i++) {
    assert.ok(Math.hypot(p.getX(i), p.getZ(i)) >= 11.75);
    assert.ok(n.getY(i) > 0.99);
  }
});
test("branching trees and segmented arches produce finite render geometry", () => {
  const g = new T.Group();
  tree(g, 0, 0, 5, 19, surface("test leaves", 0x4f7855));
  arch(g, 0, 0);
  arch(g, 6, 0, 1, true);
  valid(g);
});

test("visible shoreline and walking collision agree across every region", async () => {
  const { terrain } = await import("./model.mjs");
  const { layout, shoreRadius } = await import("./content.mjs");
  for (let ch = 0; ch < 6; ch++)
    for (const a of [-0.3, 0, 0.3]) {
      const p = layout(ch).islands[0],
        r = shoreRadius(p.r, ch * 17, a);
      assert.equal(
        terrain(
          ch,
          p.x + Math.sin(a) * (r - 0.3),
          p.z + Math.cos(a) * (r - 0.3),
        ),
        0,
      );
      assert.equal(
        terrain(
          ch,
          p.x + Math.sin(a) * (r + 0.3),
          p.z + Math.cos(a) * (r + 0.3),
        ),
        null,
      );
    }
});
