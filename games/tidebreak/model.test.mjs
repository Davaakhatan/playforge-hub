import { test } from "node:test";
import assert from "node:assert/strict";
import { Adventure, fresh, sanitize, terrain, distance } from "./model.mjs";
import { chapters, bridges, layout } from "./content.mjs";

function defeat(sim, enemy) {
  sim.player.x = enemy.x;
  sim.player.z = enemy.z + 1;
  for (let i = 0; !enemy.dead && i < 40; i++) {
    sim.time += 0.4;
    sim.attack();
  }
  assert.ok(enemy.dead, enemy.id + " must be defeatable");
}
for (let ch = 0; ch < 6; ch++) {
  test(`chapter ${ch + 1}: objectives, guardian, gate, checkpoint and memories`, () => {
    const save = fresh();
    save.chapter = ch;
    save.unlocked = ch;
    const sim = new Adventure(save),
      boss = sim.enemies.find((e) => e.type === "boss");
    sim.player.x = boss.x;
    sim.player.z = boss.z + 1;
    sim.attack();
    assert.equal(
      boss.hp,
      boss.max,
      "guardian remains protected until objectives complete",
    );
    sim.enemies.filter((e) => e.type !== "boss").forEach((e) => defeat(sim, e));
    for (const node of sim.objects.filter((o) => o.type === "node")) {
      sim.player.x = node.x;
      sim.player.z = node.z;
      sim.kest.x = node.x;
      sim.kest.z = node.z;
      sim.interact();
      assert.ok(node.done);
    }
    assert.ok(sim.ready);
    for (const m of sim.objects.filter((o) => o.type === "memory")) {
      sim.player.x = m.x;
      sim.player.z = m.z;
      sim.interact();
    }
    assert.equal(save.memories.length, 3);
    defeat(sim, boss);
    const restored = new Adventure(sanitize(JSON.parse(JSON.stringify(save))));
    assert.ok(restored.ready);
    assert.ok(restored.enemies.find((e) => e.type === "boss").dead);
    assert.ok(terrain(ch, restored.player.x, restored.player.z) !== null);
    const gate = sim.objects.find((o) => o.type === "gate");
    sim.player.x = gate.x;
    sim.player.z = gate.z;
    sim.interact();
    assert.ok(save.clears.includes(ch));
    assert.ok(
      sim.events.some((e) => e.type === (ch === 5 ? "ending" : "chapter")),
    );
    assert.equal(save.unlocked, Math.min(5, ch + 1));
  });
  test(`chapter ${ch + 1}: all islands reachable by uninterrupted walkable routes`, () => {
    const a = layout(ch).islands,
      adj = a.map(() => []);
    for (let i = 0; i < bridges.length; i++) {
      if (i === 3 || i === 7) continue;
      const [u, v] = bridges[i];
      adj[u].push(v);
      adj[v].push(u);
      for (let k = 0; k <= 200; k++) {
        const t = k / 200;
        assert.equal(
          terrain(
            ch,
            a[u].x + (a[v].x - a[u].x) * t,
            a[u].z + (a[v].z - a[u].z) * t,
          ),
          0,
          `bridge ${i} at ${t}`,
        );
      }
    }
    const visited = new Set([0]),
      q = [0];
    while (q.length)
      for (const v of adj[q.shift()])
        if (!visited.has(v)) {
          visited.add(v);
          q.push(v);
        }
    assert.equal(visited.size, a.length);
    for (const o of layout(ch).objects)
      assert.equal(terrain(ch, o.x, o.z), 0, o.id);
  });
}
test("sequence rejects out-of-order lenses and escort requires nearby companion", () => {
  for (const ch of [2, 4]) {
    const s = fresh();
    s.chapter = ch;
    const sim = new Adventure(s);
    sim.enemies.forEach((e) => (e.dead = true));
    const node = sim.objects.find((o) => o.id === "node1");
    Object.assign(sim.player, { x: node.x, z: node.z });
    sim.interact();
    assert.equal(node.done, false);
    assert.equal(sim.ready, false);
  }
});
test("movement is frame-rate independent; jump lands and dash respects energy/cooldown", () => {
  const a = new Adventure(),
    b = new Adventure();
  for (let i = 0; i < 60; i++) a.tick(1 / 60, { z: -1 });
  for (let i = 0; i < 120; i++) b.tick(1 / 120, { z: -1 });
  assert.ok(distance(a.player, b.player) < 1e-8);
  assert.ok(Math.abs(a.player.z - 15) < 1e-6);
  a.jump();
  for (let i = 0; i < 60; i++) a.tick(1 / 60);
  assert.equal(a.player.y, 0);
  assert.ok(a.player.onGround);
  a.dash(1, 0);
  const energy = a.player.energy;
  a.dash(1, 0);
  assert.equal(a.player.energy, energy);
  for (let i = 0; i < 20; i++) a.tick(1 / 60);
  assert.ok(a.player.x > 4);
  assert.ok(a.player.x < 6);
});
test("fall, death and retry restore checkpoint without erasing objectives", () => {
  const sim = new Adventure();
  sim.player.x = 500;
  for (let i = 0; i < 90; i++) sim.tick(1 / 60);
  assert.equal(sim.player.x, 0);
  assert.ok(sim.player.hp < sim.maxHP);
  sim.player.inv = 0;
  sim.hurt(1000);
  assert.ok(sim.ended);
  sim.save.difficulty = 0;
  sim.retry();
  assert.equal(sim.player.hp, 150);
  assert.ok(!sim.ended);
  assert.ok(sim.player.onGround);
});
test("telegraphed attacks, invulnerability and second-phase boss projectiles", () => {
  const sim = new Adventure();
  sim.objects.filter((o) => o.type === "node").forEach((o) => (o.done = true));
  sim.updateReady();
  const boss = sim.enemies.find((e) => e.type === "boss");
  boss.hp = boss.max * 0.4;
  boss.mode = "wind";
  boss.timer = 0.01;
  Object.assign(sim.player, { x: boss.x, z: boss.z + 4 });
  sim.tick(0.02);
  assert.equal(sim.bullets.length, 16);
  assert.ok(sim.player.hp < sim.maxHP);
  const hp = sim.player.hp;
  sim.hurt(20);
  assert.equal(sim.player.hp, hp);
});
test("upgrades cap at three, charge correct cost, and malformed saves recover safely", () => {
  const sim = new Adventure();
  sim.save.salvage = 200;
  assert.ok(sim.upgrade("heart"));
  assert.equal(sim.maxHP, 125);
  assert.equal(sim.save.salvage, 180);
  sim.upgrade("heart");
  sim.upgrade("heart");
  assert.equal(sim.upgrade("heart"), false);
  assert.equal(sim.upgrade("nope"), false);
  const s = sanitize({
    chapter: 999,
    unlocked: 2,
    salvage: -5,
    memories: [1, 1, -2, 90, "4"],
    upgrades: { blade: 100 },
    difficulty: "oops",
  });
  assert.equal(s.chapter, 2);
  assert.equal(s.salvage, 0);
  assert.deepEqual(s.memories, [1]);
  assert.equal(s.upgrades.blade, 3);
  assert.equal(s.difficulty, 1);
});
