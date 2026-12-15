// Port order is north, east, south, west. The ticket feeds the middle left tile.
const curves = [true, true, false, false, true, false, true, true, false];
export const initial = [0, 0, 2, 1, 2, 0, 1, 1, 2];
export function ports(index, turn) {
  return [turn, (turn + (curves[index] ? 1 : 2)) % 4];
}
export function trace(turns) {
  let tile = 3,
    incoming = 3;
  const path = new Set();
  while (!path.has(tile)) {
    const pair = ports(tile, turns[tile]);
    if (!pair.includes(incoming)) break;
    path.add(tile);
    const exit = pair.find((p) => p !== incoming);
    if (exit === 1 && tile % 3 === 2)
      return {
        path,
        route: tile === 2 ? "archive" : tile === 8 ? "freight" : null,
      };
    if (exit === 3 && tile % 3 === 0) break;
    tile += [-3, 1, 3, -1][exit];
    if (tile < 0 || tile > 8) break;
    incoming = (exit + 2) % 4;
  }
  return { path, route: null };
}
export function signalBoard(dialog, turns, ward, leave, depart) {
  const panel = document.createElement("div");
  panel.id = "signals";
  panel.innerHTML =
    '<small>OBSERVATION CAR　/　24</small><h2>The missing line</h2><p></p><div class="rails"><b>24 →</b><div id="tiles"></div><b>→ Archive</b><b>→ Freight</b></div><p id="hint" aria-live="polite"></p><div id="commands"></div>';
  dialog.replaceChildren(panel);
  panel.querySelector("p").textContent = ward
    ? "Bram taps the upper socket with his bandaged finger. “Archive keeps the names. Freight keeps the weights.”"
    : "Jun brushes salt from the lower socket. “Freight weighs every tanker, even the ones marked empty. Archive has the passenger names.”";
  const tiles = panel.querySelector("#tiles"),
    commands = panel.querySelector("#commands");
  const names = ["north", "east", "south", "west"];
  for (let i = 0; i < 9; i++) {
    const button = document.createElement("button");
    button.onclick = () => {
      turns[i] = (turns[i] + 1) % 4;
      update();
    };
    tiles.append(button);
  }
  function command(label, fn) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = fn;
    commands.append(b);
  }
  function update() {
    const { path, route } = trace(turns);
    Array.from(tiles.children).forEach((b, i) => {
      const pair = ports(i, turns[i]);
      b.setAttribute(
        "aria-label",
        "Row " +
          (1 + Math.floor(i / 3)) +
          ", column " +
          ((i % 3) + 1) +
          ", " +
          pair.map((p) => names[p]).join(" to "),
      );
      b.classList.toggle("powered", path.has(i));
      b.innerHTML =
        '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="' +
        (curves[i] ? "M30 0 Q30 30 60 30" : "M30 0 V60") +
        '" transform="rotate(' +
        turns[i] * 90 +
        ' 30 30)" fill="none" stroke="currentColor" stroke-width="7"/><circle cx="8" cy="8" r="2" fill="currentColor"/></svg>';
    });
    panel.querySelector("#hint").textContent = route
      ? "Line open. You can transmit once before the station detects you."
      : "Rotate tiles to connect 24 to either exit. Lit rail carries the signal.";
    commands.replaceChildren();
    if (route)
      command(
        route === "archive" ? "Read the manifest" : "Weigh the tankers",
        () => depart(route),
      );
    command("Reset", () => {
      turns.splice(0, 9, ...initial);
      update();
    });
    command("Step away", leave);
  }
  update();
}
