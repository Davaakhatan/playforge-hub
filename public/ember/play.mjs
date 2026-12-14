import {
  board,
  realms,
  start,
  step,
  won,
  danger,
  solve,
  daily,
  target,
  moves,
} from './rules.mjs';
import { icon } from './art.mjs';
const root = document.querySelector('main'),
  params = new URLSearchParams(location.search);
const web = location.protocol !== 'file:' && params.has('hub'),
  day = Math.floor(Date.now() / 86400000);
let mode = 1,
  realm = 0,
  b,
  s,
  path,
  history,
  challenge = false,
  live = false,
  audio,
  mute = localStorage.quiet === '1',
  stars = {},
  rival = '',
  ghost = [],
  account = '',
  msg = '';
const store = 'ember21.';
function sound(f) {
  if (mute || !window.AudioContext) return;
  audio ??= new AudioContext();
  const o = audio.createOscillator(),
    g = audio.createGain();
  o.frequency.value = f;
  o.connect(g);
  g.connect(audio.destination);
  g.gain.value = 0.055;
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.28);
  o.start();
  o.stop(audio.currentTime + 0.29);
}
function btn(text, action, cls = '') {
  return (
    '<button class="' +
    cls +
    '" data-act="' +
    action +
    '">' +
    text +
    '</button>'
  );
}
const key = (l, m = mode) => m + '-' + l;
const total = () => Object.values(stars).reduce((a, v) => a + v, 0);
function next() {
  let i = 1;
  while (i < 60 && stars[key(i)]) i++;
  return i;
}
const intro = [
  'Guide Pip to the moon gate. Gather every ember to bring back the dawn.',
  'The iron gates have sealed the pass. Find the golden key first.',
  'The river wakes on alternate turns. Wait for the thorns to fade.',
  'Twin mirrors bend the trail. Step inside one to emerge from the other.',
  'The old roads are falling away. Cross each cracked stone only once.',
  'The night watches from the stones. Return the final lights to the sky.',
];
const coats = ['Sunfire', 'Jade', 'Ice', 'Lilac', 'Crimson', 'Midnight'];
const costs = [0, 9, 24, 48, 90, 150];
let fur = 0;
function scenery(i) {
  document.body.dataset.realm = i;
  document.body.style.setProperty('--scene', 'url(realm' + i + '.webp)');
}
function wardrobe() {
  live = false;
  document.body.className = 'play';
  scenery(fur);
  root.innerHTML =
    '<section><small>' +
    total() +
    ' stars collected</small><h2>Spirit coats</h2><p>Reach par for three stars. Clear a trail on another difficulty to earn more.</p><div class="coats">' +
    coats
      .map(
        (name, i) =>
          '<button data-act="fur' +
          i +
          '" aria-pressed="' +
          (fur === i) +
          '" ' +
          (costs[i] > total() ? 'disabled' : '') +
          '><span style="filter:hue-rotate(' +
          [0, 119, 179, 247, 325, 205][i] +
          'deg)">' +
          icon('fox') +
          '</span>' +
          name +
          '<br><b>' +
          (costs[i] > total()
            ? costs[i] + ' ★'
            : fur === i
              ? 'Equipped'
              : 'Equip') +
          '</b></button>',
      )
      .join('') +
    '</div><div class="row">' +
    btn('Home', 'home') +
    '</div></section>';
}
function home() {
  live = false;
  document.body.className = '';
  root.innerHTML =
    '<section><small>Six realms · 60 trails</small><h1>Emberbound</h1><p>' +
    intro[0] +
    '</p><div class="row">' +
    ['Easy', 'Medium', 'Hard']
      .map(
        (v, i) =>
          '<button aria-pressed="' +
          (mode === i) +
          '" data-act="mode' +
          i +
          '">' +
          v +
          '</button>',
      )
      .join('') +
    '</div><p>' +
    [
      '200 turns and hints',
      'Six extra turns and hints',
      'Two extra turns • No hints',
    ][mode] +
    ' · ' +
    total() +
    ' ★</p><div class="row">' +
    btn(
      (stars[key(1)] ? 'Continue' : 'Begin') + '  ·  ' + next() + '  →',
      'begin',
      'primary',
    ) +
    btn('Realm map', 'map') +
    '</div><div class="row">' +
    btn('Daily race', 'daily') +
    btn('Coats', 'coats') +
    btn(mute ? 'Sound off' : 'Sound on', 'mute') +
    '</div><div class="help">' +
    (msg || (account ? 'Cloud saves on' : 'Saved on this device')) +
    '</div></section>';
}
function map() {
  scenery(realm);
  live = false;
  document.body.className = 'play';
  root.innerHTML =
    '<section><small>Realm ' +
    (realm + 1) +
    ' of 6</small><h2>' +
    realms[realm] +
    '</h2><p>' +
    intro[realm] +
    '</p><div class="map">' +
    Array.from({ length: 10 }, (_, i) => {
      let l = realm * 10 + i + 1;
      return (
        '<button data-act="level' +
        l +
        '" ' +
        (l > next() ? 'disabled' : '') +
        '>' +
        l +
        '<br><b>' +
        ('★'.repeat(stars[key(l)] || 0) || '·') +
        '</b></button>'
      );
    }).join('') +
    '</div><div class="row">' +
    btn('‹', 'prev') +
    btn('Home', 'home') +
    btn('›', 'more') +
    '</div></section>';
}
function launch(l, race = false) {
  b = race ? daily(day) : board(l);
  realm = b.world;
  s = start();
  path = '';
  history = [];
  challenge = race;
  live = true;
  document.body.className = 'play';
  scenery(realm);
  document.body.style.setProperty(
    '--stone',
    ['#418479', '#a27549', '#418ac3', '#8662a4', '#bb6149', '#484689'][realm],
  );
  document.body.style.setProperty(
    '--fog',
    ['#042c23', '#603016', '#043769', '#3f1251', '#77220b', '#15124e'][realm] +
      '88',
  );
  paint();
}
function limit() {
  return challenge ? 200 : [200, b.par + 6, b.par + 2][mode];
}
function paint(note = '', hint = '') {
  const { n, items, locks, spikes, cracks, guard, portals } = b;
  const left = items.filter((_, i) => !(s.bag & (1 << i))).length;
  let tiles = '';
  for (let p = 0; p < n * n; p++) {
    const m = moves.find((m) => target(b, s.p, m) === p),
      near = m && step(b, s, m),
      i = items.indexOf(p);
    const name = b.walls.includes(p)
      ? 'rock'
      : s.gone & (1 << cracks.indexOf(p))
        ? 'pit'
        : p === n * n - 1
          ? 'gate'
          : i >= 0 && !(s.bag & (1 << i))
            ? i === 0 && realm
              ? 'key'
              : 'orb'
            : locks.includes(p) && !(s.bag & 1)
              ? 'lock'
              : spikes.includes(p)
                ? 'thorn'
                : guard.includes(p)
                  ? 'eye'
                  : cracks.includes(p)
                    ? 'crack'
                    : portals.includes(p)
                      ? 'warp'
                      : '';
    const hot = danger(b, p, s.t + 1);
    tiles +=
      '<button aria-label="' +
      (p === s.p ? 'Pip' : name || 'Step') +
      ' ' +
      ((p % n) + 1) +
      ',' +
      (1 + Math.floor(p / n)) +
      '" data-act="' +
      (m || 'far') +
      '" class="' +
      (name === 'pit' || name === 'rock' ? 'pit ' : '') +
      (near && m !== 'W' ? 'near ' : '') +
      (hot ? 'hot ' : '') +
      (m && hint === m ? 'tip' : '') +
      '">' +
      (name && name !== 'pit'
        ? icon(name, name === 'orb' || name === 'key' ? 'lit' : '')
        : '') +
      (challenge && ghost[path.length] === p ? icon('fox', 'ghost') : '') +
      (s.p === p ? icon('fox', 'fox') : '') +
      '</button>';
  }
  root.innerHTML =
    '<div class="game"><div class="board" style="--n:' +
    n +
    '">' +
    tiles +
    '</div><aside><small>' +
    (challenge ? 'Daily race · UTC' : 'Trail ' + b.level + ' / 60') +
    '</small><h2>' +
    realms[realm] +
    '</h2><div class="row"><b>' +
    path.length +
    (limit() <= 200 ? ' / ' + limit() : '') +
    ' turns</b> · Par ' +
    b.par +
    ' · ' +
    (left ? left + ' left' : 'Gate lit') +
    '</div><div class="help">' +
    (challenge && ghost.length
      ? 'Rival • ' + (ghost.length - 1) + ' turns. '
      : '') +
    (realm >= 2 ? 'Red is unsafe next turn. ' : '') +
    (realm > 0 ? 'Key opens locks. ' : '') +
    (realm >= 3 ? 'Purple rings teleport. ' : '') +
    (realm >= 4 ? 'Cracks collapse.' : '') +
    '</div><p class="status" aria-live="polite">' +
    (note ||
      (!left
        ? 'Reach the gate.'
        : path.length === 0
          ? 'Tap a neighboring tile or use arrows. Collect all lights.'
          : 'Collect every light, then enter the gate.')) +
    '</p><div class="row">' +
    btn('Undo', 'undo') +
    btn('Wait', 'W') +
    (!challenge && mode !== 2 ? btn('Hint', 'hint') : '') +
    btn('Retry', 'retry') +
    btn('Home', 'home') +
    '</div></aside></div>';
}
async function finish() {
  live = false;
  sound(880);
  const earned = path.length === b.par ? 3 : path.length <= b.par + 2 ? 2 : 1;
  if (!challenge) {
    const k = key(b.level);
    stars[k] = Math.max(earned, stars[k] || 0);
    localStorage[store + account] = JSON.stringify(stars);
  }
  root.innerHTML =
    '<section><small>' +
    '★'.repeat(earned) +
    ' · ' +
    path.length +
    ' turns · Par ' +
    b.par +
    '</small><h2>' +
    (challenge
      ? rival
        ? path.length === rival.length
          ? 'A tie!'
          : path.length < rival.length
            ? 'Race won'
            : 'Rival wins'
        : 'Daily complete'
      : b.level === 60
        ? 'Dawn returns'
        : b.level % 10
          ? 'Gate restored'
          : 'Realm restored') +
    '</h2><p>' +
    (challenge
      ? 'Your shortest verified route counts toward the weekly cup.'
      : b.level === 60
        ? 'All six realms shine again. Pip follows the first sunrise home.'
        : intro[Math.floor(b.level / 10)]) +
    '</p><div class="row">' +
    (!challenge && b.level < 60 ? btn('Next trail →', 'next', 'primary') : '') +
    btn('Retry', 'retry') +
    btn('Home', 'home') +
    '</div><p id="sync">' +
    (account
      ? 'Syncing…'
      : challenge
        ? 'Sign in on the web to compete.'
        : 'Saved on device') +
    '</p></section>';
  if (account) {
    const el = document.getElementById('sync');
    try {
      const res = await fetch('/api/arena', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: challenge ? 'race' : 'save',
          day,
          path,
          level: b.level,
          mode,
        }),
      });
      el.textContent = res.ok
        ? challenge
          ? 'Race recorded · See Arena'
          : 'Cloud save complete'
        : 'Sync failed. Retry this trail or sign in again.';
    } catch {
      el.textContent = 'Offline · Cloud save failed';
    }
  }
}
function act(a) {
  if (a === 'home') return home();
  if (a === 'coats') return wardrobe();
  if (a.startsWith('fur')) {
    fur = Number(a.slice(3));
    localStorage['coat.' + account] = fur;
    document.body.dataset.coat = fur;
    return wardrobe();
  }
  if (a === 'mute') {
    mute = !mute;
    localStorage.quiet = mute ? '1' : '0';
    return home();
  }
  if (a.startsWith('mode')) {
    mode = +a.slice(4);
    return home();
  }
  if (a === 'begin') return launch(next());
  if (a === 'map') {
    realm = Math.floor((next() - 1) / 10);
    return map();
  }
  if (a === 'more' || a === 'prev') {
    realm = (realm + (a === 'more' ? 1 : 5)) % 6;
    return map();
  }
  if (a.startsWith('level')) return launch(+a.slice(5));
  if (a === 'daily') return launch(1, true);
  if (a === 'retry') return launch(b.level, challenge);
  if (a === 'next') return launch(b.level + 1);
  if (!live) return;
  if (a === 'undo') {
    if (history.length) {
      s = history.pop();
      path = path.slice(0, -1);
    }
    return paint();
  }
  if (a === 'hint') {
    const route = solve(b, s);
    return route && route.length + path.length <= limit()
      ? paint(
          'Try ' +
            { L: 'left', R: 'right', U: 'up', D: 'down', W: 'waiting' }[
              route[0]
            ],
          route[0],
        )
      : paint('Undo or retry to find another route.');
  }
  if (path.length >= limit())
    return paint('Turn limit reached. Undo or retry.');
  const to = step(b, s, a);
  if (!to) return paint('Blocked. Choose a lit edge or undo.');
  history.push(s);
  sound(to.bag !== s.bag ? 660 : 240 + (path.length % 4) * 32);
  s = to;
  path += a;
  if (won(b, s)) return finish();
  paint(path.length >= limit() ? 'Turn limit reached. Undo or retry.' : '');
}
root.onclick = (e) => {
  const button = e.target.closest('button');
  if (button) act(button.dataset.act);
};
window.onkeydown = (e) => {
  if (
    !live ||
    e.repeat ||
    (e.key === ' ' && document.activeElement?.tagName === 'BUTTON')
  )
    return;
  const a = {
    ArrowLeft: 'L',
    ArrowUp: 'U',
    ArrowRight: 'R',
    ArrowDown: 'D',
    a: 'L',
    w: 'U',
    s: 'D',
    d: 'R',
    z: 'undo',
    ' ': 'W',
    Escape: 'home',
  }[e.key];
  if (a) {
    e.preventDefault();
    act(a);
  }
};
let cloud = {};
if (web)
  try {
    const data = await fetch('/api/arena', {
      signal: AbortSignal.timeout(3500),
    }).then((r) => r.json());
    account = data.me || '';
    cloud = data.stars || {};
    rival =
      data.runs?.find((r) => r.username === params.get('rival'))?.path || '';
    if (rival) {
      let g = start();
      ghost = [0];
      for (const m of rival) {
        g = step(dailyCached(), g, m);
        ghost.push(g.p);
      }
    }
  } catch {
    msg = 'Offline · Device saves only';
  }
function dailyCached() {
  return (b ??= daily(day));
}
try {
  stars = JSON.parse(localStorage[store + account] || '{}');
} catch {}
for (const k in cloud) stars[k] = Math.max(stars[k] || 0, cloud[k]);
const choice = Number(localStorage['coat.' + account] || 0);
if (costs[choice] <= total()) fur = choice;
document.body.dataset.coat = fur;
if (params.has('race')) launch(1, true);
else home();
