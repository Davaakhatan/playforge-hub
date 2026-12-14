'use strict';
const $ = (s) => document.querySelector(s);
const slug = location.hash.slice(1);
const games = {
  'frost-trail': [
    'Frost Trail',
    'Tap adjacent ice or use the arrow keys. Visit every tile once and reach the star last. Undo or reset if you get stuck.',
    frost,
  ],
  'circuit-bloom': [
    'Circuit Bloom',
    'Light every tile. Each switch also flips its neighbors above, below, left and right.',
    circuit,
  ],
  'pixel-runner': [
    'Pixel Runner',
    'Tap or press Space to jump over the neon barriers.',
    runner,
  ],
  'space-defender': [
    'Space Defender',
    'Tap a lane or use ← → to catch every asteroid with your shield.',
    lanes,
  ],
  'neon-shift': [
    'Neon Shift',
    'Tap a lane or use ← → to dodge traffic.',
    lanes,
  ],
  'puzzle-quest': [
    'Puzzle Quest',
    'Flip tiles to match all eight pairs. Each turn costs one point.',
    memory,
  ],
  'farm-life': [
    'Farm Life',
    'Pick golden wheat for 2 points. Green sprouts cost 1. Harvest for 30 seconds!',
    farm,
  ],
  'dungeon-crawler-x': [
    'Dungeon Crawler X',
    'Get the key and reach the door. Use arrows or tap neighboring tiles.',
    dungeon,
  ],
};
const [title, instructions, init] = games[slug];
document.title = title;
document.body.style.backgroundImage = 'url(' + slug + '.webp)';
const canvas = $('canvas'),
  ctx = canvas.getContext('2d'),
  board = $('section'),
  modal = $('article'),
  start = $('#start');
const gameId = new URLSearchParams(location.search).get('game');
const submit = $('#submit');
const key = 'playforge:best:' + slug;
let best = Number(localStorage.getItem(key)) || 0,
  points = 0,
  playing = false,
  resume = false,
  last = 0,
  frame;
let tick, move;
function score(value) {
  points = Math.max(0, value);
  $('#score').textContent = 'Score ' + points;
  $('#best').textContent = 'Best ' + best;
}
function overlay(label, message, button) {
  playing = false;
  cancelAnimationFrame(frame);
  $('main').inert = true;
  modal.hidden = false;
  $('h1').textContent = label;
  $('p').textContent = message;
  $('#retry').hidden = !resume;
  start.textContent = button;
  start.focus();
}
function finish(label = 'Game over') {
  best = Math.max(best, points);
  localStorage.setItem(key, String(best));
  overlay(label, 'Score ' + points + ' · Best ' + best, 'Play again');
  if (!gameId || !points) return;
  submit.hidden = false;
  submit.disabled = false;
  submit.textContent = 'Post score to leaderboard';
  submit.onclick = async () => {
    start.disabled = true;
    submit.disabled = true;
    submit.textContent = 'Posting…';
    try {
      const response = await fetch(
        '/api/games/' + encodeURIComponent(gameId) + '/scores',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ score: points }),
        },
      );
      if (!response.ok) throw Error();
      const { entry } = await response.json();
      submit.textContent = 'Posted · Rank #' + entry.rank;
    } catch {
      submit.disabled = false;
      submit.textContent = 'Could not post · Retry';
    } finally {
      start.disabled = false;
      start.focus();
    }
  };
}
function pause() {
  if (!playing) return;
  resume = true;
  overlay('Paused', instructions, 'Resume');
}
$('#pause').onclick = pause;
$('#retry').onclick = () => {
  resume = false;
  start.click();
};
window.addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
function loop(now) {
  if (!playing) return;
  tick(Math.min(0.05, (now - last) / 1000));
  last = now;
  if (playing) frame = requestAnimationFrame(loop);
}
start.onclick = () => {
  submit.hidden = true;
  modal.hidden = true;
  $('main').inert = false;
  playing = true;
  if (!resume) {
    board.replaceChildren();
    $('nav').replaceChildren();
    $('#hint').textContent = instructions;
    score(0);
    board.hidden = canvas.hidden = $('nav').hidden = true;
    canvas.onpointerdown = null;
    tick = null;
    move = null;
    init();
  }
  resume = false;
  if (tick) {
    last = performance.now();
    frame = requestAnimationFrame(loop);
  }
};
document.onkeydown = (e) => {
  if (!playing) return;
  if (e.key === 'Escape' || e.key === 'p') pause();
  if (
    move &&
    (e.key.startsWith('Arrow') || (e.key === ' ' && init === runner))
  ) {
    e.preventDefault();
    if (!e.repeat) move(e.key);
  }
};
overlay(title, instructions, 'Start game');

const random = (n) => Math.floor(Math.random() * n);
function tile(parent, label, action) {
  const button = document.createElement('button');
  button.textContent = label;
  button.onclick = action;
  parent.append(button);
  return button;
}
function memory() {
  board.hidden = false;
  const deck = Array.from('◆●▲★✿☀☂♥'.repeat(2));
  let first = null,
    remaining = 8,
    wait = 0,
    second;
  score(100);
  while (deck.length) {
    const symbol = deck.splice(random(deck.length), 1)[0];
    const button = tile(board, '?', () => {
      if (!playing || wait > 0 || first === button) return;
      button.textContent = symbol;
      if (!first) {
        first = button;
        return;
      }
      score(points - 1);
      if (first.textContent === symbol) {
        first.disabled = button.disabled = true;
        first = null;
        remaining--;
        $('#hint').textContent =
          8 - remaining + ' / 8 pairs · ' + (100 - points) + ' attempts';
        if (!remaining) finish('All pairs found');
      } else {
        second = button;
        wait = 0.72;
      }
    });
  }
  tick = (dt) => {
    if (wait > 0 && (wait -= dt) <= 0) {
      first.textContent = second.textContent = '?';
      first = null;
    }
  };
}
function farm() {
  board.hidden = false;
  let time = 30,
    combo = 0,
    next = 0;
  for (let i = 0; i < 16; i++) {
    const crop = tile(board, '🌱', () => {
      combo = crop.textContent === '🌾' ? combo + 1 : 0;
      score(points + (combo ? (combo % 5 === 0 ? 5 : 2) : -1));
      crop.textContent = '🌱';
    });
  }
  tick = (dt) => {
    time -= dt;
    next -= dt;
    if (next <= 0) {
      const sprouts = [...board.children].filter((c) => c.textContent === '🌱');
      if (sprouts.length) sprouts[random(sprouts.length)].textContent = '🌾';
      next = 0.25 + time / 85;
    }
    $('#hint').textContent =
      Math.max(0, Math.ceil(time)) +
      's left · Chain ' +
      combo +
      ' · Every fifth +5 · Sprout −1';
    if (time <= 0) finish('Harvest complete');
  };
}
function dungeon() {
  board.hidden = false;
  const pad = $('nav');
  pad.hidden = false;
  const walls = [
    [1, 5, 9, 7],
    [4, 6, 10, 13],
    [5, 6, 8, 10],
    [2, 4, 9, 10],
  ][random(4)];
  let pos = 0,
    locked = true;
  score(100);
  function draw() {
    [...board.children].forEach((cell, i) => {
      cell.textContent =
        i === pos
          ? '♞'
          : i === 15
            ? '🚪'
            : i === 3 && locked
              ? '🔑'
              : walls.includes(i)
                ? '🧱'
                : '·';
      const near =
        Math.abs((i % 4) - (pos % 4)) + Math.abs((i >> 2) - (pos >> 2)) === 1;
      cell.disabled = walls.includes(i) || !near || (locked && i === 15);
      cell.style.boxShadow = cell.disabled ? 'none' : 'inset 0 0 0 2px #72ffe1';
    });
    $('#hint').textContent = locked
      ? 'Find the key 🔑'
      : 'Door unlocked! Reach the exit.';
  }
  function step(i) {
    if (i < 0 || i > 15 || walls.includes(i) || (i === 15 && locked)) return;
    if (Math.abs((i % 4) - (pos % 4)) + Math.abs((i >> 2) - (pos >> 2)) !== 1)
      return;
    pos = i;
    score(points - 1);
    if (i === 3) locked = false;
    draw();
    if (i === 15) finish('Dungeon cleared');
  }
  for (let i = 0; i < 16; i++) tile(board, '', () => step(i));
  const directions = {
    ArrowLeft: -1,
    ArrowUp: -4,
    ArrowDown: 4,
    ArrowRight: 1,
  };
  move = (k) => step(pos + directions[k]);
  Object.keys(directions).forEach((k, i) =>
    tile(pad, '←↑↓→'[i], () => move(k)),
  );
  draw();
}
function rect(color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}
function runner() {
  canvas.hidden = false;
  let height = 0,
    v = 0,
    x = 810,
    speed = 345,
    distance = 0;
  const skyline = Array.from({ length: 32 }, () => random(170) + 60);
  let buffered = 0;
  move = () => {
    buffered = 0.115;
    if (!height) {
      v = 720;
      buffered = 0;
    }
  };
  canvas.onpointerdown = move;
  tick = (dt) => {
    distance += speed * dt;
    x -= speed * dt;
    if (height === 0 && buffered > 0) {
      v = 720;
      buffered = 0;
    }
    buffered -= dt;
    v -= 1860 * dt;
    height = Math.max(0, height + v * dt);
    const sky = ctx.createLinearGradient(0, 0, 0, 370);
    sky.addColorStop(0, '#26104b');
    sky.addColorStop(0.7, '#fa5086');
    sky.addColorStop(1, '#ffb646');
    rect(sky, 0, 0, 800, 450);
    for (let y = -100; y <= 100; y += 8) {
      const w = Math.sqrt(10000 - y * y);
      rect('#ffcf75', 555 - w, 174 + y, w * 2, 6);
    }
    skyline.forEach((h, i) => {
      const left = ((((i * 48 - distance * 0.22) % 1536) + 1536) % 1536) - 50;
      rect('#2c1752', left, 380 - h, 49, h);
      for (let n = 0; n < h - 18; n += 18)
        rect(n % 36 ? '#7436ac' : '#5e76c2', left + 8, 390 - h + n, 22, 6);
    });
    rect('#170e31', 0, 370, 800, 80);
    rect('#5ffbff', 0, 370, 800, 5);
    for (let i = 0; i < 10; i++)
      rect('#6134aa', 100 * i - (distance % 100), 395, 56, 4);
    const y = 370 - height;
    rect('#fb345d', 64, y - 46, 78, 9);
    rect('#100921', 125, y - 68, 39, 33);
    rect('#fff', 146, y - 56, 19, 6);
    rect('#100921', 121, y - 37, 36, 27);
    const stride = Math.sin(distance * 0.06) * 8;
    rect('#100921', 117 + stride, y - 12, 16, 12);
    rect('#100921', 146 - stride, y - 12, 16, 12);
    rect('#ff275c', x, 316, 34, 54);
    rect('#ffdda4', x, 316, 34, 7);
    if (x < 157 && x + 34 > 123 && height < 54) finish();
    else if (x < -34) {
      x = 820 + random(200);
      speed = Math.min(690, speed + 24);
      $('#hint').textContent =
        'Sector ' +
        (1 + Math.floor((points + 1) / 5)) +
        ' · ' +
        Math.round((speed / 345) * 100) +
        '% pace · Tap to jump';
      score(points + 1);
    }
  };
}
function lanes() {
  canvas.hidden = false;
  const space = slug === 'space-defender';
  let lane = 1,
    other = random(3),
    reserve = 1,
    y = -65,
    offset = 0;
  move = (k) =>
    (lane = Math.max(
      0,
      Math.min(2, lane + (k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0)),
    ));
  canvas.onpointerdown = (e) =>
    (lane = Math.min(2, Math.floor((e.offsetX / canvas.clientWidth) * 3)));
  function car(x, y, color) {
    rect('#090921', x - 36, y + 8, 72, 54);
    rect(color, x - 30, y, 60, 72);
    rect('#142040', x - 24, y + 16, 48, 25);
    rect('#ffe4bc', x - 26, y + 2, 14, 6);
    rect('#ffe4bc', x + 12, y + 2, 14, 6);
    rect('#ff0047', x - 26, y + 64, 52, 5);
  }
  tick = (dt) => {
    const delta = dt * Math.min(580, 215 + points * 19);
    y += delta;
    offset += delta;
    rect(space ? '#080e27' : '#201d39', 0, 0, 800, 450);
    if (space)
      for (let i = 0; i < 95; i++)
        rect('#9baafa', (i * 173) % 800, (i * 29 + offset * 0.34) % 450, 2, 4);
    rect('#784aff33', (lane * 800) / 3, 0, 800 / 3, 450);
    for (const x of [266, 533])
      for (let i = -1; i < 7; i++)
        rect(space ? '#264768' : '#cb93ed', x, i * 80 + (offset % 80), 5, 44);
    const player = (lane * 800) / 3 + 133,
      target = (other * 800) / 3 + 133;
    if (space) {
      rect('#39efff', player - 68, 340, 136, 7);
      for (let i = 0; i < 8; i++)
        rect('#e2ecfc', player - 6 * i, 354 + i * 8, 12 * i + 6, 8);
      rect('#55caff', player - 6, 378, 14, 24);
      rect('#ffa943', player - 10, 418, 22, 18);
      ctx.beginPath();
      ctx.arc(target, y + 32, 34, 0, Math.PI * 2);
      ctx.fillStyle = '#cb8964';
      ctx.fill();
      rect('#995848', target - 18, y + 12, 18, 16);
      rect('#995848', target + 5, y + 40, 14, 12);
    } else {
      car(player, 345, '#ff419c');
      car(target, y, '#ffc13c');
    }
    const hit = y + 65 >= 342 && y < 415 && lane === other;
    if (space ? hit : y > 450) {
      score(points + 1);
      other = random(3);
      y = -80;
      if (points % 10 === 0) reserve = 1;
    } else if (space ? y > 355 : hit) {
      if (!reserve) {
        finish();
        return;
      }
      reserve = 0;
      y = -90;
      other = random(3);
    }
    $('#hint').textContent =
      (reserve ? 'Shield ready' : 'Shield spent') +
      ' · ' +
      (space ? 'Catch meteors' : 'Avoid traffic') +
      ' · Recharge every 10';
  };
}

// Each circuit starts from an all-lit board and applies reversible switches.
function circuit() {
  board.hidden = false;
  const lights = Array(16).fill(true);
  let stage = 1,
    turns = 0;
  const played = [];
  const tools = $('nav');
  tools.hidden = false;
  tile(tools, 'Undo', () => {
    if (played.length) {
      flip(played.pop());
      turns++;
      paint();
    }
  });
  tile(tools, 'Reset circuit', () => {
    while (played.length) flip(played.pop());
    turns = 0;
    paint();
  });
  const tiles = lights.map((_, i) => tile(board, '', () => press(i)));
  function flip(i) {
    for (let j = 0; j < 16; j++) {
      if (Math.abs((i % 4) - (j % 4)) + Math.abs((i >> 2) - (j >> 2)) <= 1)
        lights[j] = !lights[j];
    }
  }
  function paint() {
    tiles.forEach((tile, i) => {
      tile.textContent = lights[i] ? 'ϟ' : '·';
      tile.style.background = lights[i]
        ? 'linear-gradient(#189be8,#184dac)'
        : '#111833';
      tile.style.color = lights[i] ? '#fff9ae' : '#5c7fa3';
      tile.style.boxShadow = lights[i]
        ? 'inset 0 0 15px #56efff'
        : 'inset 0 0 10px #020524';
      tile.setAttribute('aria-label', 'Switch ' + (i + 1));
      tile.setAttribute('aria-pressed', String(lights[i]));
    });
    $('#hint').textContent =
      'Circuit ' +
      stage +
      '/8 · ' +
      turns +
      (turns === 1 ? ' move' : ' moves') +
      ' · Light every tile';
  }
  function setup() {
    played.length = 0;
    turns = 0;
    lights.fill(true);
    const available = lights.map((_, i) => i);
    for (let n = 0; n < stage + 1; n++)
      flip(available.splice(random(available.length), 1)[0]);
    if (lights.every(Boolean)) flip(5);
    paint();
  }
  function press(i) {
    played.push(i);
    flip(i);
    turns++;
    paint();
    if (!lights.every(Boolean)) return;
    score(points + Math.max(10, 100 + 10 * stage - 5 * turns));
    if (++stage > 8) finish('Grid restored');
    else setup();
  }
  setup();
}

// Plan a complete route across each island without revisiting melted ice.
function frost() {
  board.hidden = false;
  const routes = [
    [0, 1, 2, 6, 5, 4, 8, 9, 10, 11, 15],
    [3, 7, 6, 2, 1, 5, 4, 8, 12, 13, 14, 10, 11],
    [12, 8, 4, 0, 1, 2, 3, 7, 6, 5, 9, 13, 14, 15],
    [15, 11, 7, 3, 2, 6, 5, 1, 0, 4, 8, 12, 13, 9, 10],
    [0, 1, 5, 4, 8, 12, 13, 9, 10, 14, 15, 11, 7, 6, 2, 3],
  ];
  let island = 0,
    trail = [0],
    undos = 0;
  const cells = Array.from({ length: 16 }, (_, i) =>
    tile(board, '', () => step(i)),
  );
  const pad = $('nav');
  pad.hidden = false;
  tile(pad, 'Undo', () => {
    if (trail.length > 1) {
      trail.pop();
      undos++;
      draw();
    }
  });
  tile(pad, 'Reset island', () => {
    if (trail.length > 1) {
      trail = [trail[0]];
      undos++;
      draw();
    }
  });
  function adjacent(i) {
    const j = trail.at(-1);
    return (
      i >= 0 &&
      i < 16 &&
      Math.abs((i % 4) - (j % 4)) + Math.abs((i >> 2) - (j >> 2)) === 1
    );
  }
  function draw() {
    const route = routes[island];
    cells.forEach((cell, i) => {
      const here = i === trail.at(-1),
        open = route.includes(i) && !trail.includes(i);
      cell.disabled =
        !open ||
        !adjacent(i) ||
        (i === route.at(-1) && trail.length !== route.length - 1);
      cell.style.background = here
        ? '#2457be'
        : open
          ? 'linear-gradient(#d8ffff,#55d1f8)'
          : '#071c39';
      cell.style.opacity = cell.disabled && !here ? '.57' : '1';
      cell.textContent = here
        ? '🦊'
        : open
          ? i === route.at(-1)
            ? '⭐'
            : '❄'
          : '';
      cell.style.color = '#135e91';
      cell.setAttribute('aria-label', 'Ice ' + (i + 1));
    });
    $('#hint').textContent =
      'Island ' +
      (island + 1) +
      '/5 · ' +
      (route.length - trail.length) +
      ' tiles left · Finish on the star';
    if (cells.every((c) => c.disabled))
      $('#hint').textContent =
        'Dead end · Undo your last step or reset this island';
  }
  function step(i) {
    if (!adjacent(i) || cells[i].disabled) return;
    const route = routes[island];
    trail.push(i);
    if (i === route.at(-1) && trail.length === route.length) {
      score(points + Math.max(20, 150 - undos * 5));
      if (++island === routes.length) {
        finish('Home across the ice');
        return;
      }
      trail = [routes[island][0]];
      undos = 0;
    }
    draw();
  }
  move = (k) =>
    step(
      trail.at(-1) +
        { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[k],
    );
  draw();
}
