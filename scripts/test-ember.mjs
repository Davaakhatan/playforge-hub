import { board, solve, daily, verify } from '../public/ember/rules.mjs';
import assert from 'node:assert/strict';
const set = new Set();
for (let i = 1; i <= 100; i++) {
  const b = i <= 60 ? board(i) : daily(20800 + i);
  const path = solve(b);
  assert.equal(path.length, b.par);
  assert(verify(b, path));
  assert(!verify(b, path.slice(1)));
  assert(!verify(b, path + 'W'));
  assert(!verify(b, 'Z'));
  set.add(JSON.stringify([b.items, b.walls]));
}
assert.equal(set.size, 100);
console.log('60 campaign and 40 daily boards passed');
