const games = await fetch('./games.json').then((r) => r.json());
const $ = (s) => document.querySelector(s);
const saved = new Set(JSON.parse(localStorage.saved || '[]'));
let recent = JSON.parse(localStorage.recent || '[]'),
  tab = 'All',
  current;
const frame = $('iframe');
function closeGame() {
  frame.src = 'about:blank';
  $('aside').hidden = true;
  $('main').hidden = false;
  render();
}
function launch(game) {
  current = game;
  if (!history.state?.playing)
    history.pushState({ playing: true }, '', '#play');
  recent = [game.slug, ...recent.filter((s) => s !== game.slug)].slice(0, 12);
  localStorage.recent = JSON.stringify(recent);
  $('strong').textContent = game.title;
  $('main').hidden = true;
  $('aside').hidden = false;
  frame.src = '.' + game.url;
}
function render() {
  const q = $('input').value.trim().toLowerCase();
  const list = games.filter(
    (g) =>
      (tab === 'All' ||
        (tab === 'Saved' ? saved.has(g.slug) : recent.includes(g.slug))) &&
      [g.title, ...g.tags].join(' ').toLowerCase().includes(q),
  );
  if (tab === 'Recent')
    list.sort((a, b) => recent.indexOf(a.slug) - recent.indexOf(b.slug));
  $('h2').textContent = list.length
    ? list.length + (list.length === 1 ? ' game' : ' games')
    : tab === 'Saved'
      ? 'Tap a heart to save games.'
      : 'No games here yet.';
  $('#random').disabled = !list.length;
  $('#random').onclick = () =>
    launch(list[Math.floor(Math.random() * list.length)]);
  $('section').replaceChildren(
    ...list.map((g) => {
      const card = document.createElement('article'),
        play = document.createElement('button'),
        save = document.createElement('button'),
        img = new Image();
      img.src = '.' + g.thumbnail;
      img.alt = '';
      img.loading = 'lazy';
      play.append(img, g.title);
      play.onclick = () => launch(g);
      save.textContent = saved.has(g.slug) ? '♥' : '♡';
      save.setAttribute('aria-label', 'Save ' + g.title);
      save.setAttribute('aria-pressed', String(saved.has(g.slug)));
      save.onclick = () => {
        if (saved.has(g.slug)) saved.delete(g.slug);
        else saved.add(g.slug);
        localStorage.saved = JSON.stringify([...saved]);
        render();
      };
      card.append(play, save);
      return card;
    }),
  );
}
for (const button of document.querySelectorAll('nav [aria-pressed]'))
  button.onclick = () => {
    $('nav [aria-pressed=true]').setAttribute('aria-pressed', 'false');
    tab = button.textContent;
    button.setAttribute('aria-pressed', 'true');
    render();
  };
$('input').oninput = render;
$('#close').onclick = () => history.back();
$('#restart').onclick = () => frame.contentWindow.location.reload();
window.onpopstate = () => {
  if (history.state?.playing && current) launch(current);
  else closeGame();
};
history.replaceState(null, '', location.pathname);
render();
