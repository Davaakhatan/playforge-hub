// Shared by the renderer, hint solver and server replay verifier.
export const realms = [
  'Lantern Hollow',
  'Ironwood Pass',
  'Tideglass Falls',
  'Veil Islands',
  'Ashen Steps',
  'Crown of Night',
];
export const moves = ['L', 'R', 'U', 'D', 'W'];
export function target(b, p, m) {
  const n = b.n,
    x = p % n;
  return m === 'L'
    ? x
      ? p - 1
      : -1
    : m === 'R'
      ? x < n - 1
        ? p + 1
        : -1
      : m === 'U'
        ? p - n
        : m === 'D'
          ? p + n
          : m === 'W'
            ? p
            : -1;
}
export function danger(b, p, t) {
  return (
    (b.spikes.includes(p) && t % 2 === 1) ||
    (b.guard.includes(p) && t % 3 === 0)
  );
}
export function start() {
  return { p: 0, bag: 0, t: 0, gone: 0 };
}
export function step(b, s, m) {
  let p = target(b, s.p, m),
    { bag, gone } = s,
    t = (s.t + 1) % 6;
  if (
    p < 0 ||
    p >= b.n * b.n ||
    b.walls.includes(p) ||
    (b.locks.includes(p) && !(bag & 1)) ||
    danger(b, p, t)
  )
    return;
  const i = b.cracks.indexOf(s.p);
  if (p !== s.p && i >= 0) gone |= 1 << i;
  if (gone & (1 << b.cracks.indexOf(p))) return;
  if (p !== s.p && b.portals.includes(p))
    p = b.portals[1 - b.portals.indexOf(p)];
  const bit = b.items.indexOf(p);
  if (bit >= 0) bag |= 1 << bit;
  return { p, bag, t, gone };
}
export const won = (b, s) =>
  s.p === b.n * b.n - 1 && s.bag === (1 << b.items.length) - 1;
export function solve(b, initial = start()) {
  /** @type {Array<[ReturnType<typeof start>,string]>} */
  const queue = [[initial, '']],
    seen = new Set();
  for (let i = 0; i < queue.length; i++) {
    const [s, path] = queue[i];
    if (won(b, s)) return path;
    for (const m of moves) {
      const a = step(b, s, m);
      if (!a) continue;
      const id = ((a.gone * 64 + a.bag) * 6 + a.t) * 100 + a.p;
      if (seen.has(id)) continue;
      seen.add(id);
      queue.push([a, path + m]);
    }
  }
  return null;
}
export function board(level, seed = level) {
  let state = seed + 17401;
  function rand(n) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * n);
  }
  const world = Math.floor((level - 1) / 10),
    n = 5 + Math.floor(world / 2) + (level % 10 === 0 ? 1 : 0);
  for (let attempt = 0; attempt < 300; attempt++) {
    const free = Array.from({ length: n * n - 2 }, (_, i) => i + 1);
    function draw(k) {
      return Array.from(
        { length: k },
        () => free.splice(rand(free.length), 1)[0],
      );
    }
    const b = {
      n,
      level,
      world,
      items: draw(2 + Math.min(3, Math.floor(level / 12))),
      walls: draw(Math.floor(n * n * 0.21)),
      locks: draw(world >= 1 ? 2 : 0),
      spikes: draw(world >= 2 ? 4 : 0),
      portals: draw(world >= 3 ? 2 : 0),
      cracks: draw(world >= 4 ? 3 : 0),
      guard: draw(world >= 5 ? 6 : 0),
      par: 0,
    };
    const path = solve(b);
    if (path && path.length >= 2 * n - 2 + world + (level % 10 === 0 ? 5 : 0)) {
      b.par = path.length;
      return b;
    }
  }
  throw Error('No route');
}
export function verify(b, path) {
  if (
    typeof path !== 'string' ||
    !path.length ||
    path.length > 200 ||
    /[^LRUDW]/.test(path)
  )
    return false;
  let s = start();
  for (const m of path) {
    if (won(b, s)) return false;
    s = step(b, s, m);
    if (!s) return false;
  }
  return won(b, s);
}
export function daily(day) {
  return board(51 + ((Math.floor(day / 7) + day) % 10), day * 91);
}
