import { View } from "./view.mjs";
import { Adventure, fresh, sanitize, distance, clamp } from "./model.mjs";
import { chapters, memories, difficulties, bridges } from "./content.mjs";
import { Audio } from "./audio.mjs";
const $ = (q) => document.querySelector(q),
  screen = $("#screen"),
  hud = $("#hud"),
  canvas = $("#world"),
  sound = new Audio();
let save,
  view,
  sim,
  mode = "title",
  last = performance.now(),
  toastTime = 0,
  captionTime = 0,
  keys = new Set(),
  stick = { x: 0, y: 0 },
  cameraDrag = null,
  pointerId = null,
  gamepadWas = [],
  ready = false,
  frameCount = 0,
  performanceTime = 0,
  autoAdjusted = false;
function read() {
  try {
    return sanitize(JSON.parse(localStorage.getItem("tidebreak.v1") || "null"));
  } catch {
    return fresh();
  }
}
save = read();
sound.muted = save.muted;
function persist() {
  try {
    localStorage.setItem("tidebreak.v1", JSON.stringify(save));
  } catch {
    toast("Storage unavailable. Keep this tab open to preserve your run.");
  }
}
function toast(text) {
  $("#toast").textContent = text;
  $("#toast").classList.add("show");
  toastTime = 4;
}
function caption(speaker, text) {
  $("#caption").textContent = speaker + " — " + text;
  captionTime = 8;
}
function button(label, action, cls = "") {
  return (
    '<button class="' +
    cls +
    '" data-action="' +
    action +
    '">' +
    label +
    "</button>"
  );
}
function show(html, next = "menu") {
  mode = next;
  keys.clear();
  stick = { x: 0, y: 0 };
  $("#stick i").style.transform = "";
  screen.innerHTML = html;
  screen.hidden = false;
  hud.hidden = true;
  screen.querySelector("button")?.focus({ preventScroll: true });
}
function dialog(eye, title, text, buttons) {
  show(
    '<section class="dialog"><small>' +
      eye +
      "</small><h2>" +
      title +
      "</h2><p>" +
      text +
      '</p><div class="row">' +
      buttons +
      "</div></section>",
  );
}
function title() {
  show(
    '<section class="menu"><small>A PLAYFORGE ORIGINAL · 3D ADVENTURE</small><h1>TIDEBREAK<span>THE LAST BEACON</span></h1><p>A drowned city. A letter from the dead.<br>One last light worth crossing the sea for.</p><div class="row">' +
      button(
        save.checkpoint ? "Continue journey →" : "Begin journey →",
        "begin",
        "primary",
      ) +
      button("Chapters", "chapters") +
      '</div><div class="row">' +
      button("Settings", "settings") +
      button("Journal", "journal") +
      '</div><div class="foot">Six chapters · Exploration & combat · Saved on this device</div></section>',
    "title",
  );
}
function start(ch = save.chapter, intro = true) {
  save.chapter = ch;
  sim = new Adventure(save);
  view.load(sim);
  view.zoom = 13;
  view.pitch = 0.48;
  ready = true;
  autoAdjusted = false;
  if (intro) {
    const c = chapters[ch];
    dialog(
      c.eyebrow,
      c.name,
      c.intro[0] + ": " + c.intro[1],
      button("Enter the chapter", "enter", "primary"),
    );
  } else enter();
}
function enter() {
  if (sim.ended) {
    dialog(
      "JOURNEY INTERRUPTED",
      "Rekindle your light",
      "Your activated signals and collected memories remain.",
      button("Retry from checkpoint", "retry", "primary"),
    );
    return;
  }
  view.pitch = 0.48;
  screen.hidden = true;
  hud.hidden = false;
  mode = "play";
  view.zoom = 13;
  keys.clear();
  sound.unlock();
  caption(...chapters[sim.ch].radio);
  persist();
  canvas.focus();
}
function pause() {
  if (!ready) return title();
  dialog(
    "JOURNEY PAUSED",
    chapters[sim.ch].name,
    "Your progress is kept at signal fires and the sanctuary.",
    button("Resume", "resume", "primary") +
      button("Sanctuary upgrades", "camp") +
      button("Journal", "journal") +
      button("Settings", "settings") +
      button("Return to title", "title"),
  );
}
function settings() {
  show(
    '<section class="dialog"><small>MAKE THE JOURNEY YOURS</small><h2>Settings</h2><div class="tiles">' +
      difficulties
        .map(
          (d, i) =>
            '<button data-action="difficulty' +
            i +
            '" aria-pressed="' +
            (save.difficulty === i) +
            '"><strong>' +
            d.name +
            "</strong><span>" +
            [
              "Gentler combat. More health.",
              "The intended challenge.",
              "Faster foes. Less room for error.",
            ][i] +
            "</span></button>",
        )
        .join("") +
      '</div><p>Difficulty changes apply when you enter or retry a chapter.</p><div class="row">' +
      button(sound.muted ? "Sound off" : "Sound on", "sound") +
      ["auto", "low", "high"]
        .map(
          (q) =>
            '<button data-action="quality' +
            q +
            '" aria-pressed="' +
            (save.quality === q) +
            '">' +
            q +
            " graphics</button>",
        )
        .join("") +
      '</div><p class="help">WASD / arrows move · Drag to orbit · Space jump · Shift dodge · J strike · K pulse · E interact · Tab journal · Escape pause. Gamepad supported. Touch controls appear on touch devices.</p><div class="row">' +
      button("Back", "back", "primary") +
      "</div></section>",
  );
}
function journal() {
  show(
    '<section class="dialog"><small>' +
      save.memories.length +
      ' / 18 MEMORIES FOUND</small><h2>The voices we carry</h2><div class="scroll">' +
      memories
        .map(
          (m) =>
            '<div class="memory"><h3>' +
            (save.memories.includes(m.id) ? m.title : "Unread memory") +
            "</h3><p>" +
            (save.memories.includes(m.id)
              ? m.text
              : "Explore " +
                chapters[Math.floor(m.id / 3)].name +
                " to find this record.") +
            "</p></div>",
        )
        .join("") +
      '</div><div class="row">' +
      button("Back", "back", "primary") +
      "</div></section>",
  );
}
function camp() {
  if (mode === "play" || mode === "menu") {
    if (distance(sim.player, { x: 0, z: 23 }) > 4) {
      toast("Visit the sanctuary at the start of the island to upgrade.");
      if (mode !== "play") enter();
      return;
    }
  }
  show(
    '<section class="dialog"><small>SANCTUARY · ' +
      save.salvage +
      ' SALVAGE</small><h2>Carry the light further</h2><p>Salvage from guardians and lost caches restores the keeper’s tools.</p><div class="tiles">' +
      ["blade", "heart", "flow"]
        .map((k, i) => {
          const lv = save.upgrades[k],
            cost = 20 + lv * 20;
          return (
            '<button data-action="upgrade' +
            k +
            '" ' +
            (lv === 3 || save.salvage < cost ? "disabled" : "") +
            "><strong>" +
            ["Resonant blade", "Keeper’s heart", "Tidal flow"][i] +
            " " +
            lv +
            "/3</strong><span>" +
            [
              "+7 damage per hit",
              "+25 maximum health",
              "Faster energy and dodge recovery",
            ][i] +
            "</span><small>" +
            (lv === 3 ? "Fully restored" : cost + " salvage") +
            "</small></button>"
          );
        })
        .join("") +
      '</div><div class="row">' +
      button("Return to the journey", "resume", "primary") +
      "</div></section>",
  );
}
function chapterMenu() {
  show(
    '<section class="dialog"><small>THE SEA ROADS</small><h2>A city worth remembering</h2><div class="tiles">' +
      chapters
        .map(
          (c, i) =>
            '<button data-action="load' +
            i +
            '" ' +
            (i > save.unlocked ? "disabled" : "") +
            "><strong>0" +
            (i + 1) +
            " · " +
            c.name +
            "</strong><span>" +
            (i > save.unlocked
              ? "Finish the previous chapter"
              : save.clears.includes(i)
                ? "Completed · Replay"
                : "Enter chapter") +
            "</span></button>",
        )
        .join("") +
      '</div><div class="row">' +
      button("Back", "back") +
      button("Start a new journey", "reset") +
      "</div></section>",
  );
}
function chooseEnding() {
  dialog(
    "06 / THE LAST BEACON",
    "What should the light keep?",
    "The keeper is gone. Thousands of voices wait within the lens. Kest settles beside you. “Whatever you choose,” he says, “let it be a choice they can live with.”",
    button("Release the voices", "release", "primary") +
      button("Become their guardian", "guard"),
  );
}
function ending(choice) {
  save.ending = choice;
  save.clears = [...new Set([...save.clears, 5])];
  sim.persist();
  persist();
  const text =
    choice === "release"
      ? "Iona opens the lens. The lights rise like a thousand small suns. For a moment, Mara’s hand rests on her shoulder. Then the sea is only the sea. Kest keeps one memory of his own: the day a courier came back for him."
      : "Iona rebuilds the lens with an open door. Every voice may stay, and every voice may leave. Kest becomes its ferryman. At dawn, a courier hangs a red scarf beside the light. The city learns how to remember without holding on.";
  dialog(
    "THE JOURNEY COMPLETE",
    choice === "release"
      ? "A thousand small suns"
      : "A light with an open door",
    text,
    button("Explore the chapters", "chapters", "primary") +
      button("Read your memories", "journal") +
      button("Return to title", "title"),
  );
}
function act(a) {
  sound.unlock();
  if (a === "begin") {
    start();
    return;
  }
  if (a === "enter" || a === "resume") {
    enter();
    return;
  }
  if (a === "pause") {
    pause();
    return;
  }
  if (a === "title") {
    sim.persist();
    persist();
    title();
    return;
  }
  if (a === "back") {
    if (ready) pause();
    else title();
    return;
  }
  if (a === "settings") {
    settings();
    return;
  }
  if (a === "journal") {
    journal();
    return;
  }
  if (a === "chapters") {
    chapterMenu();
    return;
  }
  if (a.startsWith("load")) {
    const ch = Number(a.slice(4));
    if (ch <= save.unlocked) {
      save.checkpoint = null;
      start(ch);
    }
    return;
  }
  if (a === "camp") {
    camp();
    return;
  }
  if (a.startsWith("upgrade")) {
    if (sim.upgrade(a.slice(7))) {
      sound.play("objective");
      persist();
    }
    camp();
    return;
  }
  if (a === "sound") {
    sound.muted = !sound.muted;
    save.muted = sound.muted;
    persist();
    settings();
    return;
  }
  if (a.startsWith("quality")) {
    save.quality = a.slice(7);
    view.setQuality(save.quality);
    persist();
    settings();
    return;
  }
  if (a.startsWith("difficulty")) {
    save.difficulty = Number(a.slice(10));
    persist();
    settings();
    return;
  }
  if (a === "retry") {
    sim.maxHP = difficulties[save.difficulty].hp + save.upgrades.heart * 25;
    sim.retry();
    enter();
    return;
  }
  if (a === "next") {
    save.checkpoint = null;
    start(Math.min(5, sim.ch + 1));
    persist();
    return;
  }
  if (a === "reset") {
    dialog(
      "NEW JOURNEY",
      "Begin again?",
      "This replaces your campaign progress, upgrades and collected memories on this device.",
      button("Keep my journey", "chapters", "primary") +
        button("Begin again", "confirm"),
    );
    return;
  }
  if (a === "confirm") {
    save = fresh();
    sim.save = save;
    persist();
    start(0);
    return;
  }
  if (a === "release" || a === "guard") {
    ending(a);
    return;
  }
  if (a === "interact" && mode === "play") sim.interact();
}
screen.onclick = (e) => {
  const b = e.target.closest("[data-action]");
  if (b) act(b.dataset.action);
};
$("#pause").onclick = pause;
$("#journal").onclick = journal;
$("#interact").onclick = () => sim.interact();
function move() {
  let x =
    (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) -
    (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0) +
    stick.x;
  let y =
    (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) -
    (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) +
    stick.y;
  const pad = Array.from(navigator.getGamepads?.() || []).find(Boolean);
  if (pad) {
    x += Math.abs(pad.axes[0]) > 0.15 ? pad.axes[0] : 0;
    y += Math.abs(pad.axes[1]) > 0.15 ? pad.axes[1] : 0;
    if (Math.abs(pad.axes[2]) > 0.15) view.yaw -= pad.axes[2] * 0.035;
    if (Math.abs(pad.axes[3]) > 0.15)
      view.pitch = clamp(view.pitch + pad.axes[3] * 0.025, 0.28, 1);
    const mapped = ["jump", "dash", "attack", "pulse"];
    for (let i = 0; i < 4; i++) {
      if (pad.buttons[i]?.pressed && !gamepadWas[i]) action(mapped[i]);
      gamepadWas[i] = pad.buttons[i]?.pressed;
    }
    if (pad.buttons[4]?.pressed && !gamepadWas[4]) sim.interact();
    gamepadWas[4] = pad.buttons[4]?.pressed;
    if (pad.buttons[9]?.pressed && !gamepadWas[9]) pause();
    gamepadWas[9] = pad.buttons[9]?.pressed;
  }
  return {
    x: x * Math.cos(view.yaw) + y * Math.sin(view.yaw),
    z: -x * Math.sin(view.yaw) + y * Math.cos(view.yaw),
  };
}
function action(key) {
  if (mode !== "play") return;
  sound.unlock();
  if (key === "jump") sim.jump();
  if (key === "dash") {
    const dir = lastDirection;
    sim.dash(dir.x, dir.z);
  }
  if (key === "attack") sim.attack();
  if (key === "pulse") sim.attack(true);
}
let lastDirection = { x: 0, z: -1 };
document.addEventListener("keydown", (e) => {
  if (e.code === "Escape") {
    e.preventDefault();
    if (mode === "play") pause();
    else if (ready) enter();
    return;
  }
  if (e.code === "Tab" && mode === "play") {
    e.preventDefault();
    journal();
    return;
  }
  if (mode !== "play") return;
  if (
    ["Space", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(
      e.code,
    )
  )
    e.preventDefault();
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code === "Space") action("jump");
  if (e.code === "ShiftLeft" || e.code === "ShiftRight") action("dash");
  if (e.code === "KeyJ") action("attack");
  if (e.code === "KeyK") action("pulse");
  if (e.code === "KeyE") sim.interact();
});
document.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", () => {
  keys.clear();
  stick = { x: 0, y: 0 };
  if (mode === "play") pause();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && mode === "play") pause();
});
canvas.addEventListener("contextmenu", (e) => e.preventDefault());
canvas.addEventListener("pointerdown", (e) => {
  if (mode === "play") {
    cameraDrag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    canvas.setPointerCapture(e.pointerId);
  }
});
canvas.addEventListener("pointermove", (e) => {
  if (cameraDrag && cameraDrag.id === e.pointerId) {
    view.yaw -= (e.clientX - cameraDrag.x) * 0.006;
    view.pitch = clamp(
      view.pitch + (e.clientY - cameraDrag.y) * 0.004,
      0.22,
      1.1,
    );
    cameraDrag.x = e.clientX;
    cameraDrag.y = e.clientY;
  }
});
canvas.addEventListener("pointerup", () => (cameraDrag = null));
canvas.addEventListener("pointercancel", () => (cameraDrag = null));
canvas.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    view.zoom = clamp(view.zoom + e.deltaY * 0.008, 8, 21);
  },
  { passive: false },
);
const joy = $("#stick");
joy.onpointerdown = (e) => {
  pointerId = e.pointerId;
  joy.setPointerCapture(e.pointerId);
  joystick(e);
};
function joystick(e) {
  if (e.pointerId !== pointerId) return;
  const b = joy.getBoundingClientRect(),
    x = (e.clientX - b.x - b.width / 2) / (b.width * 0.34),
    y = (e.clientY - b.y - b.height / 2) / (b.height * 0.34),
    n = Math.max(1, Math.hypot(x, y));
  stick = { x: x / n, y: y / n };
  joy.querySelector("i").style.transform =
    "translate(" + stick.x * 28 + "px," + stick.y * 28 + "px)";
}
joy.onpointermove = joystick;
joy.onpointerup =
  joy.onpointercancel =
  joy.onlostpointercapture =
    () => {
      stick = { x: 0, y: 0 };
      pointerId = null;
      joy.querySelector("i").style.transform = "";
    };
for (const b of document.querySelectorAll("[data-key]"))
  b.onpointerdown = (e) => {
    e.preventDefault();
    action(b.dataset.key);
  };
window.addEventListener("resize", () => view?.resize());
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  if (mode === "play") pause();
  toast("Graphics context interrupted. Reload to restore your saved journey.");
});
function hudUpdate() {
  const p = sim.player,
    c = chapters[sim.ch],
    nodes = sim.objects.filter((o) => o.type === "node"),
    done = nodes.filter((o) => o.done).length,
    boss = sim.enemies.find((e) => e.type === "boss");
  $("#health").style.width = Math.max(0, (p.hp / sim.maxHP) * 100) + "%";
  $("#energy").style.width = p.energy + "%";
  $("#salvage").textContent =
    Math.ceil(p.hp) + " HP  ·  " + save.salvage + " salvage";
  $("#chapter").textContent = " / 0" + (sim.ch + 1);
  $("#region").textContent = c.name;
  $("#objective").textContent = sim.ready
    ? boss.dead
      ? "Enter the archway"
      : "Defeat " + c.boss
    : c.task;
  $("#detail").textContent = sim.ready
    ? "The final island lies ahead"
    : done +
      " / " +
      c.count +
      (c.kind === "escort"
        ? " · Keep Kest nearby"
        : c.kind === "sequence"
          ? " · Next lens: " + (done + 1)
          : "");
  const near = sim.nearest(),
    b = $("#interact");
  b.hidden = !near;
  if (near)
    b.textContent =
      "E  ·  " +
      {
        camp: "Rest & upgrade",
        node:
          c.kind === "archive"
            ? "Recover seal"
            : c.kind === "wardens"
              ? "Core shielded"
              : "Activate " + (near.index + 1),
        cache: "Open salvage cache",
        memory: "Read the memory",
        gate: sim.ch === 5 ? "Approach the lens" : "Travel onward",
      }[near.type];
  const showBoss = sim.ready && !boss.dead && distance(p, boss) < 26;
  $("#boss").hidden = !showBoss;
  if (showBoss) {
    $("#boss small").textContent = c.boss;
    $("#boss i").style.width = Math.max(0, (boss.hp / boss.max) * 100) + "%";
  }
  const map = $("#minimap canvas"),
    ctx = map.getContext("2d");
  const minX = Math.min(...sim.islands.map((a) => a.x - a.r)),
    maxX = Math.max(...sim.islands.map((a) => a.x + a.r));
  const minZ = Math.min(...sim.islands.map((a) => a.z - a.r)),
    maxZ = Math.max(...sim.islands.map((a) => a.z + a.r));
  const scale = Math.min(150 / (maxX - minX), 180 / (maxZ - minZ));
  ctx.clearRect(0, 0, 170, 200);
  const point = (o) => [
    85 + (o.x - (minX + maxX) / 2) * scale,
    100 + (o.z - (minZ + maxZ) / 2) * scale,
  ];
  for (const [ai, bi] of bridges) {
    ctx.strokeStyle = "#91b4ac66";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(...point(sim.islands[ai]));
    ctx.lineTo(...point(sim.islands[bi]));
    ctx.stroke();
  }
  for (const a of sim.islands) {
    ctx.fillStyle = "#6c969d99";
    ctx.beginPath();
    ctx.arc(...point(a), a.r * scale, 0, 7);
    ctx.fill();
  }
  for (const o of sim.objects) {
    if (o.done || !["node", "gate", "memory"].includes(o.type)) continue;
    ctx.fillStyle = o.type === "memory" ? "#77eee3" : "#f7cc83";
    ctx.beginPath();
    ctx.arc(...point(o), o.type === "node" ? 3 : 2, 0, 7);
    ctx.fill();
    if (o.type === "node") {
      ctx.font = "bold 11px system-ui";
      ctx.textAlign = "center";
      const [x, y] = point(o);
      ctx.fillText(String(o.index + 1), x, y - 6);
    }
  }
  ctx.fillStyle = "#fff4cf";
  ctx.beginPath();
  ctx.arc(...point(p), 3, 0, 7);
  ctx.fill();
  ctx.strokeStyle = "#fff4cf";
  ctx.lineWidth = 1.5;
  const [x, y] = point(p);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.sin(p.angle) * 8, y + Math.cos(p.angle) * 8);
  ctx.stroke();
}
function events() {
  for (const e of sim.events) {
    sound.play(e.type);
    if (e.type === "save") persist();
    if (e.type === "toast") toast(e.text);
    if (e.type === "fall")
      toast("The tide returned you to your last signal fire.");
    if (e.type === "hit") {
      view.burst(e.x, e.z, 0xffbf6b, 5);
      view.hit = 0.16;
    }
    if (e.type === "kill") view.burst(e.x, e.z, 0x96fff1, e.boss ? 35 : 12);
    if (e.type === "hurt") {
      view.hit = 0.4;
      $("#damage").style.opacity = ".45";
      setTimeout(() => ($("#damage").style.opacity = "0"), 220);
    }
    if (e.type === "loot") toast("+" + e.value + " salvage");
    if (e.type === "objective") {
      toast("Signal secured · Checkpoint saved");
      if (sim.ready) caption(...chapters[sim.ch].outro);
    }
    if (e.type === "memory") {
      const m = memories[e.index];
      dialog(
        "RECOVERED MEMORY",
        m.title,
        m.text,
        button("Keep going", "resume", "primary"),
      );
    }
    if (e.type === "camp") camp();
    if (e.type === "death")
      dialog(
        "THE TIDE CARRIES YOU HOME",
        "A light can be rekindled.",
        "Your collected memories and activated signals remain. Guardians still standing will recover.",
        button("Retry from checkpoint", "retry", "primary") +
          button("Settings", "settings"),
      );
    if (e.type === "chapter")
      dialog(
        "SEA ROAD OPEN",
        chapters[sim.ch].name + " restored",
        chapters[sim.ch].outro[1],
        button("Cross to the next chapter", "next", "primary") +
          button("Stay and explore", "resume"),
      );
    if (e.type === "ending") chooseEnding();
  }
  sim.events = [];
}
function menuPad() {
  const pad = Array.from(navigator.getGamepads?.() || []).find(Boolean);
  if (!pad) return;
  const buttons = [...screen.querySelectorAll("button:not(:disabled)")];
  const pressed = (i) => pad.buttons[i]?.pressed && !gamepadWas[i];
  if (buttons.length) {
    let at = Math.max(0, buttons.indexOf(document.activeElement));
    if (pressed(12) || pressed(14))
      buttons[(at - 1 + buttons.length) % buttons.length].focus();
    if (pressed(13) || pressed(15)) buttons[(at + 1) % buttons.length].focus();
    if (pressed(0)) document.activeElement?.click();
    else if (pressed(1) || pressed(9)) act("back");
  }
  for (let i = 0; i < pad.buttons.length; i++)
    gamepadWas[i] = pad.buttons[i].pressed;
}
function loop(now) {
  const rawdt = (now - last) / 1000,
    dt = Math.min(0.1, rawdt);
  last = now;
  if (mode === "play") {
    lastDirection = move();
    sim.moving = Math.min(1, Math.hypot(lastDirection.x, lastDirection.z));
    let remaining = dt;
    while (remaining > 0) {
      const step = Math.min(1 / 60, remaining);
      sim.tick(step, lastDirection);
      remaining -= step;
    }
    events();
    if (frameCount % 4 === 0) hudUpdate();
    if (keys.has("KeyJ")) sim.attack();
    sound.update(
      dt,
      sim.enemies.some((e) => !e.dead && distance(e, sim.player) < 9),
    );
  }
  if (mode !== "play") menuPad();
  view.frame(dt, mode === "title");
  if (toastTime > 0 && (toastTime -= dt) <= 0)
    $("#toast").classList.remove("show");
  if (captionTime > 0 && (captionTime -= dt) <= 0)
    $("#caption").textContent = "";
  frameCount++;
  performanceTime += rawdt;
  if (
    save.quality === "auto" &&
    !autoAdjusted &&
    frameCount > 120 &&
    performanceTime > 6 &&
    frameCount / performanceTime < 30
  ) {
    view.setQuality("low");
    autoAdjusted = true;
    toast("Adjusted graphics for smoother play. Change this in Settings.");
  }
  requestAnimationFrame(loop);
}
try {
  view = new View(canvas, save.quality);
  sim = new Adventure(save);
  view.load(sim);
  view.zoom = 22;
  $("#loading").hidden = true;
  title();
  requestAnimationFrame(loop);
} catch (error) {
  $("#loading").hidden = true;
  show(
    '<section class="dialog"><small>GRAPHICS UNAVAILABLE</small><h2>The sea roads need WebGL 2.</h2><p>This browser could not start the 3D renderer. Enable hardware acceleration or open the game in another current browser. Your saved journey is still on this device.</p>' +
      button("Try again", "reload") +
      "</section>",
  );
  screen.onclick = () => location.reload();
  console.error(error);
}
// Optional diagnostics is excluded from normal play.
if (new URLSearchParams(location.search).has("qa"))
  window.tidebreak = {
    get sim() {
      return sim;
    },
    get view() {
      return view;
    },
    start,
    act,
    get mode() {
      return mode;
    },
    get save() {
      return save;
    },
  };
