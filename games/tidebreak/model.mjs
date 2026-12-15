import {
  chapters,
  difficulties,
  layout,
  bridges,
  shoreRadius,
} from "./content.mjs";
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function terrain(ch, x, z) {
  const { islands } = layoutCache[ch];
  for (let i = 0; i < islands.length; i++) {
    const p = islands[i],
      dx = x - p.x,
      dz = z - p.z;
    if (
      Math.hypot(dx, dz) <
      shoreRadius(p.r, ch * 17 + i, Math.atan2(dx, dz)) - 0.25
    )
      return 0;
  }
  for (let i = 0; i < bridges.length; i++) {
    const [ai, bi] = bridges[i],
      a = islands[ai],
      b = islands[bi],
      dx = b.x - a.x,
      dz = b.z - a.z,
      len = Math.hypot(dx, dz);
    const t = ((x - a.x) * dx + (z - a.z) * dz) / (len * len);
    const cross = Math.abs((x - a.x) * dz - (z - a.z) * dx) / len;
    if (t > 0 && t < 1 && cross < 2.25) {
      // Two broken spans can be jumped. Alternate route remains available.
      if ((i === 3 || i === 7) && Math.abs(t - 0.5) * len < 1) return null;
      return 0;
    }
  }
  return null;
}
const layoutCache = chapters.map((_, i) => layout(i));
export function fresh() {
  return {
    version: 1,
    chapter: 0,
    unlocked: 0,
    difficulty: 1,
    salvage: 0,
    upgrades: { blade: 0, heart: 0, flow: 0 },
    memories: [],
    clears: [],
    ending: null,
    checkpoint: null,
    muted: false,
    quality: "auto",
  };
}
export function sanitize(raw) {
  const a = fresh();
  if (!raw || typeof raw !== "object") return a;
  for (const k of ["chapter", "unlocked"])
    a[k] = clamp(Math.trunc(Number(raw[k]) || 0), 0, 5);
  a.chapter = Math.min(a.chapter, a.unlocked);
  a.difficulty = Number.isInteger(raw.difficulty)
    ? clamp(raw.difficulty, 0, 2)
    : 1;
  a.salvage = clamp(Math.trunc(Number(raw.salvage) || 0), 0, 9999);
  for (const k in a.upgrades)
    a.upgrades[k] = clamp(Math.trunc(Number(raw.upgrades?.[k]) || 0), 0, 3);
  a.memories = Array.isArray(raw.memories)
    ? [
        ...new Set(
          raw.memories.filter((i) => Number.isInteger(i) && i >= 0 && i < 18),
        ),
      ]
    : [];
  a.clears = Array.isArray(raw.clears)
    ? [
        ...new Set(
          raw.clears.filter((i) => Number.isInteger(i) && i >= 0 && i < 6),
        ),
      ]
    : [];
  a.ending = ["release", "guard"].includes(raw.ending) ? raw.ending : null;
  a.muted = !!raw.muted;
  a.quality = ["low", "high", "auto"].includes(raw.quality)
    ? raw.quality
    : "auto";
  // Checkpoint stores cleared objectives. Combat restarts on reload.
  if (
    raw.checkpoint?.chapter === a.chapter &&
    Array.isArray(raw.checkpoint.done)
  )
    a.checkpoint = {
      chapter: a.chapter,
      done: raw.checkpoint.done.filter(
        (s) => typeof s === "string" && s.length < 20,
      ),
      boss: !!raw.checkpoint.boss,
      escort: clamp(raw.checkpoint.escort || 0, 0, 3),
    };
  return a;
}
export class Adventure {
  constructor(save = fresh()) {
    this.save = save;
    this.load(save.chapter);
  }
  load(ch) {
    this.difficulty = this.save.difficulty;
    this.ch = ch;
    this.config = chapters[ch];
    this.time = 0;
    this.events = [];
    this.ended = false;
    this.combo = 0;
    this.lastAttack = -10;
    this.pulses = [];
    this.bullets = [];
    this.effects = [];
    const data = layout(ch);
    this.islands = data.islands;
    this.objects = data.objects;
    this.enemies = data.enemies.map((e) => ({
      ...e,
      hp:
        e.type === "boss"
          ? 220 + ch * 45
          : e.type === "warden"
            ? 105
            : 36 + ch * 9,
      max:
        e.type === "boss"
          ? 220 + ch * 45
          : e.type === "warden"
            ? 105
            : 36 + ch * 9,
      timer: 1 + e.home * 0.23,
      mode: "idle",
      flash: 0,
      dead: false,
      angle: 0,
      phase: 1,
    }));
    this.maxHP =
      difficulties[this.difficulty].hp + this.save.upgrades.heart * 25;
    this.player = {
      x: 0,
      z: 22,
      y: 0,
      vy: 0,
      hp: this.maxHP,
      energy: 100,
      angle: Math.PI,
      vx: 0,
      vz: 0,
      inv: 0,
      dash: 0,
      cool: 0,
      pulse: 0,
      onGround: true,
    };
    this.kest = { x: 2, z: 21, relay: 0 };
    this.checkpoint = { x: 0, z: 22 };
    this.ready = false;
    this.toast = "";
    const cp = this.save.checkpoint;
    if (cp?.chapter === ch) {
      for (const o of this.objects) if (cp.done.includes(o.id)) o.done = true;
      if (cp.boss) this.enemies.find((e) => e.type === "boss").dead = true;
      this.kest.relay = cp.escort || 0;
      const node = this.objects
        .filter((o) => o.type === "node" && o.done)
        .at(-1);
      if (node) {
        this.player.x = node.x;
        this.player.z = node.z + 3;
        this.checkpoint = { x: node.x, z: node.z + 3 };
        this.kest.x = node.x + 2;
        this.kest.z = node.z + 3;
      }
    }
    for (const e of this.enemies)
      if (
        e.node !== undefined &&
        this.objects.find((o) => o.id === "node" + e.node)?.done
      )
        e.dead = true;
    for (const o of this.objects)
      if (o.type === "memory" && this.save.memories.includes(o.index))
        o.done = true;
    this.updateReady();
  }
  emit(type, data = {}) {
    this.events.push({ type, ...data });
  }
  persist() {
    this.save.chapter = this.ch;
    this.save.checkpoint = {
      chapter: this.ch,
      done: this.objects.filter((o) => o.done).map((o) => o.id),
      boss: this.enemies.find((e) => e.type === "boss").dead,
      escort: this.kest.relay,
    };
    this.emit("save");
  }
  updateReady() {
    this.ready = this.objects
      .filter((o) => o.type === "node")
      .every((o) => o.done);
  }
  nearest() {
    const p = this.player;
    return this.objects
      .filter(
        (o) =>
          !o.done && distance(p, o) < 3.4 && (o.type !== "gate" || this.ready),
      )
      .sort((a, b) => distance(a, p) - distance(b, p))[0];
  }
  interact() {
    const o = this.nearest();
    if (!o || this.player.y > 1.2) return;
    if (o.type === "camp") {
      this.player.hp = this.maxHP;
      this.player.energy = 100;
      this.persist();
      this.emit("camp");
      return;
    }
    if (o.type === "memory") {
      o.done = true;
      if (!this.save.memories.includes(o.index)) {
        this.save.memories.push(o.index);
        this.save.salvage += 8;
      }
      this.persist();
      this.emit("memory", { index: o.index });
      return;
    }
    if (o.type === "cache") {
      o.done = true;
      this.save.salvage += o.value;
      this.persist();
      this.emit("loot", { value: o.value });
      return;
    }
    if (o.type === "gate") {
      const boss = this.enemies.find((e) => e.type === "boss");
      if (!boss.dead) {
        this.emit("toast", { text: "The guardian still holds this crossing." });
        return;
      }
      if (!this.save.clears.includes(this.ch)) this.save.clears.push(this.ch);
      if (this.ch === 5) {
        this.emit("ending");
        return;
      }
      this.save.unlocked = Math.max(this.save.unlocked, this.ch + 1);
      this.persist();
      this.emit("chapter");
      return;
    }
    const kind = this.config.kind;
    if (kind === "wardens") {
      this.emit("toast", { text: "Defeat the warden to break this core." });
      return;
    }
    if (
      kind === "sequence" &&
      o.index !== this.objects.filter((o) => o.type === "node" && o.done).length
    ) {
      this.emit("toast", {
        text: "Tune the lenses in order. Follow the gold marker.",
      });
      return;
    }
    if (kind === "escort" && distance(this.kest, o) > 4.8) {
      this.emit("toast", {
        text: "Stay close to Kest and bring him to the relay.",
      });
      return;
    }
    if (this.enemies.some((e) => !e.dead && distance(e, o) < 8)) {
      this.emit("toast", { text: "Clear the guardians around the relay." });
      return;
    }
    o.done = true;
    this.checkpoint = { x: o.x, z: o.z + 3 };
    this.player.hp = Math.min(this.maxHP, this.player.hp + 30);
    this.save.salvage += 10;
    if (kind === "escort") this.kest.relay++;
    this.updateReady();
    this.persist();
    this.emit("objective", { index: o.index });
    if (this.ready)
      this.emit("toast", {
        text: "Crossing restored. Confront the guardian at the far gate.",
      });
  }
  upgrade(k) {
    const level = this.save.upgrades[k];
    if (level === undefined || level >= 3) return false;
    const cost = 20 + level * 20;
    if (this.save.salvage < cost) return false;
    this.save.salvage -= cost;
    this.save.upgrades[k]++;
    this.maxHP =
      difficulties[this.difficulty].hp + this.save.upgrades.heart * 25;
    this.player.hp = this.maxHP;
    this.persist();
    return true;
  }
  jump() {
    const p = this.player;
    if (p.onGround) {
      p.vy = 8;
      p.onGround = false;
      this.emit("jump");
    }
  }
  dash(dx, dz) {
    const p = this.player;
    if (p.cool > 0 || p.energy < 24) return;
    const len = Math.hypot(dx, dz) || 1;
    if (dx || dz) {
      p.vx = (dx / len) * 22;
      p.vz = (dz / len) * 22;
    } else {
      p.vx = Math.sin(p.angle) * 22;
      p.vz = Math.cos(p.angle) * 22;
    }
    p.energy -= 24;
    p.dash = 0.22;
    p.cool = Math.max(0.35, 0.85 - this.save.upgrades.flow * 0.14);
    p.inv = 0.35;
    this.emit("dash");
  }
  attack(pulse = false) {
    const p = this.player;
    if (
      pulse ? p.pulse > 0 || p.energy < 40 : this.time - this.lastAttack < 0.36
    )
      return;
    if (pulse) {
      p.energy -= 40;
      p.pulse = 3.2;
      this.emit("pulse");
      this.pulses.push({ x: p.x, z: p.z, t: 0, r: 8 });
    } else {
      this.combo = this.time - this.lastAttack < 0.9 ? (this.combo + 1) % 3 : 0;
      this.lastAttack = this.time;
      this.emit("attack");
    }
    const range = pulse ? 8 : 3.8;
    const enemies = this.enemies.filter(
      (e) => !e.dead && distance(e, p) < range && e.mode !== "locked",
    );
    const target = enemies.sort((a, b) => distance(a, p) - distance(b, p))[0];
    if (target && !pulse) p.angle = Math.atan2(target.x - p.x, target.z - p.z);
    for (const e of enemies) {
      if (e.type === "boss" && !this.ready) continue;
      if (!pulse) {
        const dot =
          Math.sin(p.angle) * (e.x - p.x) + Math.cos(p.angle) * (e.z - p.z);
        if (dot < -0.5) continue;
      }
      const amount =
        (pulse ? 26 : 17 + this.combo * 6) + this.save.upgrades.blade * 7;
      e.hp -= amount;
      e.flash = 0.18;
      if (e.type !== "boss" && e.type !== "warden") {
        e.mode = "stun";
        e.timer = 0.35;
      }
      this.emit("hit", { x: e.x, z: e.z, amount });
      if (e.hp <= 0) this.kill(e);
    }
  }
  kill(e) {
    if (e.dead) return;
    e.dead = true;
    this.save.salvage += e.type === "boss" ? 35 : 3;
    if (e.node !== undefined) {
      this.objects.find((o) => o.id === "node" + e.node).done = true;
      this.updateReady();
      this.persist();
      this.emit("objective");
    }
    this.emit("kill", { x: e.x, z: e.z, boss: e.type === "boss" });
    if (e.type === "boss") {
      this.persist();
      this.emit("toast", {
        text: "The guardian has fallen. Approach the archway.",
      });
    }
  }
  hurt(amount) {
    const p = this.player;
    if (p.inv > 0 || this.ended) return;
    p.hp -= amount * difficulties[this.difficulty].damage;
    p.inv = 0.85;
    this.emit("hurt");
    if (p.hp <= 0) {
      this.ended = true;
      this.emit("death");
    }
  }
  retry() {
    this.difficulty = this.save.difficulty;
    this.maxHP =
      difficulties[this.difficulty].hp + this.save.upgrades.heart * 25;
    this.player.x = this.checkpoint.x;
    this.player.z = this.checkpoint.z;
    this.player.y = 0;
    this.player.vy = 0;
    this.player.hp = this.maxHP;
    this.player.inv = 2;
    this.player.energy = 100;
    this.player.dash = 0;
    this.player.onGround = true;
    this.player.cool = 0;
    this.player.pulse = 0;
    this.bullets = [];
    this.ended = false;
    for (const e of this.enemies)
      if (!e.dead) {
        const home = layoutCache[this.ch].enemies.find((o) => o.id === e.id);
        e.x = home.x;
        e.z = home.z;
        e.hp = e.max;
        e.mode = "idle";
        e.timer = 1.5;
      }
  }
  tick(dt, input = {}) {
    dt = clamp(dt, 0, 0.033);
    if (this.ended) return;
    this.time += dt;
    const p = this.player;
    p.inv = Math.max(0, p.inv - dt);
    p.cool = Math.max(0, p.cool - dt);
    p.pulse = Math.max(0, p.pulse - dt);
    p.energy = Math.min(
      100,
      p.energy + dt * (14 + this.save.upgrades.flow * 3),
    );
    let dx = input.x || 0,
      dz = input.z || 0,
      len = Math.hypot(dx, dz);
    if (len > 1) {
      dx /= len;
      dz /= len;
    }
    if (p.dash > 0) {
      p.dash -= dt;
      dx = p.vx / 7;
      dz = p.vz / 7;
    } else if (len > 0.05) p.angle = Math.atan2(dx, dz);
    p.x += dx * 7 * dt;
    p.z += dz * 7 * dt;
    p.vy -= 22 * dt;
    p.y += p.vy * dt;
    const floor = terrain(this.ch, p.x, p.z);
    if (floor !== null && p.y <= floor && p.vy <= 0 && p.y > -0.8) {
      p.y = floor;
      p.vy = 0;
      p.onGround = true;
    } else p.onGround = false;
    if (p.y < -8) {
      this.player.inv = 0;
      this.hurt(18);
      if (!this.ended) {
        p.x = this.checkpoint.x;
        p.z = this.checkpoint.z;
        p.y = 0;
        p.vy = 0;
        p.inv = 1.5;
        this.emit("fall");
      }
    }
    const k = this.kest,
      d = distance(k, p);
    if (d > 2 && p.y >= 0) {
      const speed = this.config.kind === "escort" ? 3.7 : 8;
      k.x += ((p.x - k.x) / d) * speed * dt;
      k.z += ((p.z - k.z) / d) * speed * dt;
    }
    for (const e of this.enemies) {
      e.flash = Math.max(0, e.flash - dt);
      if (e.dead) continue;
      const d = distance(e, p),
        home = this.islands[e.home],
        range = e.type === "boss" ? 21 : 15;
      e.angle = Math.atan2(p.x - e.x, p.z - e.z);
      if (e.type === "boss" && !this.ready) {
        e.mode = "locked";
        continue;
      }
      if (e.mode === "locked") {
        e.mode = "idle";
        e.timer = 1;
      }
      if (d > range || p.y < -1) {
        e.mode = "idle";
        continue;
      }
      e.timer -= dt;
      if (e.mode === "stun") {
        if (e.timer <= 0) e.mode = "idle";
        continue;
      }
      const special = e.type === "boss" || e.type === "warden",
        ranged = e.type === "ranged";
      if (e.mode === "wind") {
        if (e.timer <= 0) {
          if (ranged) {
            this.bullets.push({
              x: e.x,
              z: e.z,
              y: 1,
              dx: Math.sin(e.angle) * 9,
              dz: Math.cos(e.angle) * 9,
              t: 4,
            });
          } else if (special) {
            const phase = e.hp < e.max * 0.5 ? 2 : 1;
            const count = e.type === "boss" ? 8 + phase * 4 : 6;
            for (let i = 0; i < count; i++) {
              const a = (i * Math.PI * 2) / count + this.time * 0.2;
              this.bullets.push({
                x: e.x,
                z: e.z,
                y: 0.6,
                dx: Math.sin(a) * (5 + phase),
                dz: Math.cos(a) * (5 + phase),
                t: 3.7,
              });
            }
            if (d < 5 && p.y < 1.5) this.hurt(22);
          } else if (d < 2.5 && p.y < 1.7) this.hurt(12);
          e.mode = "recover";
          e.timer = special ? 1.6 : 1;
          this.emit("enemyAttack", { x: e.x, z: e.z, special });
        }
        continue;
      }
      if (e.mode === "recover") {
        if (e.timer <= 0) e.mode = "idle";
        continue;
      }
      const stop = special ? 5 : ranged ? 10 : 1.8;
      if (d > stop) {
        const speed =
          (special ? 1.5 : 2.7 + this.ch * 0.17) *
          difficulties[this.difficulty].speed;
        const nx = e.x + ((p.x - e.x) / d) * speed * dt,
          nz = e.z + ((p.z - e.z) / d) * speed * dt;
        if (
          terrain(this.ch, nx, nz) !== null &&
          Math.hypot(nx - home.x, nz - home.z) < home.r + 3
        ) {
          e.x = nx;
          e.z = nz;
        }
      } else if (e.timer <= 0) {
        e.mode = "wind";
        e.timer = special ? 1.1 : ranged ? 0.85 : 0.65;
        this.emit("warning");
      }
    }
    for (const b of this.bullets) {
      b.x += b.dx * dt;
      b.z += b.dz * dt;
      b.t -= dt;
      if (distance(b, p) < 0.75 && p.y < 1.5) {
        this.hurt(11);
        b.t = 0;
      }
    }
    this.bullets = this.bullets.filter((b) => b.t > 0);
    this.pulses = this.pulses.filter((a) => (a.t += dt) < 0.65);
  }
}
