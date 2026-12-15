import { test } from "node:test";
import assert from "node:assert/strict";
const { initial, trace } = await import("./signal.mjs");
test("ticket starts disconnected, each terminal needs a continuous route", () => {
  assert.equal(trace(initial).route, null);
  for (const [name, tiles, turns] of [
    ["archive", [3, 4, 1, 2], [1, 3, 1, 1]],
    ["freight", [3, 4, 7, 8], [1, 2, 0, 3]],
  ]) {
    const state = initial.slice();
    tiles.forEach((tile, i) => (state[tile] = turns[i]));
    assert.equal(trace(state).route, name);
    assert.deepEqual([...trace(state).path], tiles);
    for (const index of tiles) {
      const broken = state.slice();
      broken[index] = (broken[index] + 1) % 4;
      assert.notEqual(trace(broken).route, name);
    }
  }
});
