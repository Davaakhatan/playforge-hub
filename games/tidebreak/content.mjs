export const chapters = [
  {
    name: "The drowned post",
    eyebrow: "01 / THE ARRIVAL",
    color: 0x479987,
    sky: 0x8dbfca,
    sea: 0x176b7d,
    accent: 0xffc27a,
    sun: 0xffd6a0,
    task: "Restore three signal fires",
    kind: "signal",
    intro: [
      "IONA",
      "The sea took this city seventeen years ago. Yesterday, a letter arrived from my mother. It was still wet.",
    ],
    radio: [
      "KEST",
      "Courier identification confirmed. Your mother built the beacon. Her voice is still inside it. Find the signal fires. I can open a route.",
    ],
    outro: [
      "IONA",
      "These fires aren’t burning fuel. They’re burning voices. Who gave the city permission to remember us?",
    ],
    memory: [
      "A brass nameplate, polished by salt. MARA VEY — KEEPER OF THE WEST LIGHT.",
      "A letter never delivered. “Iona, if the sea rises, take the red scarf. I will find you by its color.”",
      "The keeper’s log. Every light holds one life. Extinguishing it releases the memory.",
    ],
    boss: "Harbor watch",
    count: 3,
  },
  {
    name: "The glass archive",
    eyebrow: "02 / THE WITNESS",
    color: 0x577d9e,
    sky: 0x9eafce,
    sea: 0x324f7a,
    accent: 0x85efff,
    sun: 0xe3e7ff,
    task: "Recover four archive seals",
    kind: "archive",
    intro: [
      "KEST",
      "The archivists called it preservation. They never wrote down what it cost.",
    ],
    radio: [
      "IONA",
      "Four seals. Four doors. Someone wanted this truth to be difficult to find.",
    ],
    outro: [
      "KEST",
      "The storm was not an accident. The keeper raised the sea to cool the beacon. Mara tried to stop him.",
    ],
    memory: [
      "A recording of the evacuation. Children first. Then the sick. The keeper cuts the transmission.",
      "A ledger of names. Beside each one, the same word. CONSENT: ASSUMED.",
      "Mara’s research. A memory can be released. It does not have to be erased.",
    ],
    boss: "Glass curator",
    count: 4,
  },
  {
    name: "The orchard of bells",
    eyebrow: "03 / THE COMPANION",
    color: 0x9a8d63,
    sky: 0xe4bd9c,
    sea: 0x59858c,
    accent: 0xffd35a,
    sun: 0xffd1a0,
    task: "Escort Kest through three relays",
    kind: "escort",
    intro: [
      "KEST",
      "I know this place. I have never been here. I can hear a bell that nobody is ringing.",
    ],
    radio: [
      "IONA",
      "Stay near me. We’ll find out whose memory they put inside you.",
    ],
    outro: [
      "KEST",
      "I was a ferry pilot. I carried the last children out. I think… one of them was you.",
    ],
    memory: [
      "A pilot’s cap hangs in a tree. Its lining is embroidered with the name KESTREL.",
      "A child’s drawing of a boat with wings. On the back, “Thank you for waiting.”",
      "The bells record the wind. Some days they sound like people laughing.",
    ],
    boss: "Orchard sentinel",
    count: 3,
  },
  {
    name: "The furnace below",
    eyebrow: "04 / THE RESISTANCE",
    color: 0x726460,
    sky: 0xc38d87,
    sea: 0x3b3c55,
    accent: 0xff8555,
    sun: 0xffb486,
    task: "Defeat the three furnace wardens",
    kind: "wardens",
    intro: [
      "IONA",
      "The machines are feeding the city into the furnace. Roads. Houses. Everything that proves people lived here.",
    ],
    radio: [
      "KEST",
      "The three wardens keep the furnace running. Break their cores and the upper gate will open.",
    ],
    outro: ["IONA", "No more fuel. No more stolen names. We finish this now."],
    memory: [
      "A work roster. Twelve-hour shifts became eighteen. Then no one was allowed to leave.",
      "Mara’s broken compass. The needle points toward the beacon. It always has.",
      "A maintenance note. “The keeper speaks to the light as though it can forgive him.”",
    ],
    boss: "Furnace heart",
    count: 3,
  },
  {
    name: "The sky causeway",
    eyebrow: "05 / THE ASCENT",
    color: 0x7588a4,
    sky: 0xadb9da,
    sea: 0x385b88,
    accent: 0xcbb4ff,
    sun: 0xf2d6ff,
    task: "Tune three sky lenses in order",
    kind: "sequence",
    intro: [
      "KEST",
      "The path above the clouds was built for keepers. Perhaps it can carry a courier too.",
    ],
    radio: [
      "IONA",
      "I can see the beacon. Three lenses stand between us. The rings show the order.",
    ],
    outro: [
      "MARA’S RECORDING",
      "Iona. You don’t owe the dead your life. Whatever happens next, make it your choice.",
    ],
    memory: [
      "A small garden above the storm. Someone tended these flowers until the very end.",
      "The keeper’s private journal. “If I let them go, I will be alone with what I did.”",
      "The final letter is blank. Mara left the ending for you.",
    ],
    boss: "Storm herald",
    count: 3,
  },
  {
    name: "The last beacon",
    eyebrow: "06 / THE CHOICE",
    color: 0x576783,
    sky: 0x879bb8,
    sea: 0x23475e,
    accent: 0xffd993,
    sun: 0xffd698,
    task: "Break the keeper’s three anchors",
    kind: "final",
    intro: [
      "THE KEEPER",
      "I saved their voices. I saved everything. Tell me what else I could have done.",
    ],
    radio: ["IONA", "You could have let them choose."],
    outro: ["KEST", "The light is yours now. So is the choice."],
    memory: [
      "Mara’s last transmission. “A life is more than the echo it leaves behind.”",
      "A seat by the window. The keeper waited here for an answer that never came.",
      "The city below is silent. For the first time, the silence feels like peace.",
    ],
    boss: "The Heliarch",
    count: 3,
  },
];
export const memories = chapters.flatMap((c, ch) =>
  c.memory.map((text, i) => ({
    id: ch * 3 + i,
    title: [
      "A name in the salt",
      "An unfinished letter",
      "A keeper’s promise",
      "An evacuation",
      "Consent assumed",
      "A way to release",
      "The ferry pilot",
      "A boat with wings",
      "Bells in the wind",
      "The last shift",
      "A broken compass",
      "Forgiveness",
      "A garden in the sky",
      "The keeper’s fear",
      "Your choice",
      "More than an echo",
      "The empty chair",
      "Silence",
    ][ch * 3 + i],
    text,
  })),
);
export const difficulties = [
  { name: "Story", hp: 150, damage: 0.55, speed: 0.85 },
  { name: "Adventure", hp: 100, damage: 1, speed: 1 },
  { name: "Tempest", hp: 85, damage: 1.35, speed: 1.12 },
];
export const islands = [
  [0, 18, 12],
  [0, -7, 12],
  [-24, -22, 11],
  [24, -22, 11],
  [0, -42, 13],
  [-25, -58, 10],
  [25, -58, 10],
  [0, -80, 15],
];
export const bridges = [
  [0, 1],
  [1, 2],
  [1, 3],
  [2, 4],
  [3, 4],
  [4, 5],
  [4, 6],
  [5, 7],
  [6, 7],
];
export function world(ch) {
  // Hand-authored regional routes: split harbor, archive quadrangle, winding
  // orchard, furnace crucible, sky ascent, and a broad final sanctuary.
  const regions = [
    [
      [0, 18, 12],
      [0, -7, 12],
      [-24, -22, 11],
      [24, -22, 11],
      [0, -42, 13],
      [-25, -58, 10],
      [25, -58, 10],
      [0, -80, 15],
    ],
    [
      [0, 18, 12],
      [0, -9, 11],
      [-29, -12, 12],
      [29, -12, 12],
      [0, -40, 14],
      [-30, -52, 11],
      [30, -52, 11],
      [0, -84, 16],
    ],
    [
      [0, 18, 12],
      [-4, -9, 12],
      [-32, -28, 13],
      [24, -30, 12],
      [-4, -57, 13],
      [-32, -78, 12],
      [24, -83, 11],
      [-4, -112, 16],
    ],
    [
      [0, 18, 12],
      [0, -9, 11],
      [-29, -29, 14],
      [29, -29, 14],
      [0, -50, 16],
      [-30, -76, 10],
      [30, -76, 10],
      [0, -103, 18],
    ],
    [
      [0, 18, 12],
      [7, -9, 10],
      [-20, -34, 10],
      [33, -33, 10],
      [6, -61, 12],
      [-21, -86, 10],
      [33, -90, 10],
      [6, -119, 15],
    ],
    [
      [0, 18, 12],
      [0, -10, 13],
      [-31, -35, 13],
      [31, -35, 13],
      [0, -58, 16],
      [-29, -83, 12],
      [29, -83, 12],
      [0, -110, 20],
    ],
  ];
  return regions[ch].map(([x, z, r]) => ({ x, z, r, y: 0 }));
}
export function layout(ch) {
  const a = world(ch),
    c = chapters[ch];
  const nodes = (c.count === 4 ? [2, 3, 5, 6] : [2, 3, 4]).map((idx, i) => ({
    id: "node" + i,
    type: "node",
    island: idx,
    x: a[idx].x,
    z: a[idx].z,
    done: false,
    index: i,
  }));
  const objects = [
    { id: "camp", type: "camp", x: 0, z: 23, y: 0 },
    { id: "gate", type: "gate", x: a[7].x, z: a[7].z - 8, y: 0 },
    ...nodes,
  ];
  for (let i = 0; i < 3; i++) {
    const p = a[[1, 5, 6][i]];
    objects.push({
      id: "memory" + i,
      type: "memory",
      x: p.x + (i ? 2 : 5),
      z: p.z - 3,
      index: ch * 3 + i,
    });
  }
  for (let i = 0; i < a.length; i++) {
    const p = a[i];
    objects.push({
      id: "cache" + i,
      type: "cache",
      x: p.x - 5,
      z: p.z + 3,
      value: 5 + ch,
    });
  }
  const enemies = [];
  for (let i = 1; i < 7; i++) {
    const p = a[i];
    for (let k = 0; k < (i === 1 ? 1 : 2 + (ch > 2 ? 1 : 0)); k++)
      enemies.push({
        id: "e" + i + "-" + k,
        x: p.x + (k - 1) * 4,
        z: p.z - 4,
        home: i,
        type: (i + k + ch) % 3 === 0 ? "ranged" : "melee",
      });
  }
  if (c.kind === "wardens")
    for (let i = 0; i < 3; i++) {
      const p = a[[2, 3, 4][i]];
      enemies.push({
        id: "warden" + i,
        x: p.x,
        z: p.z - 2,
        home: [2, 3, 4][i],
        type: "warden",
        node: i,
      });
    }
  const p = a[7];
  enemies.push({ id: "boss", x: p.x, z: p.z, home: 7, type: "boss" });
  return { islands: a, objects, enemies };
}

// Shared by collision and render geometry so irregular shorelines stay honest.
export function shoreRadius(radius, seed, angle) {
  return (
    radius *
    (1.055 +
      0.018 * Math.sin(angle * 7 + seed) +
      0.025 * Math.sin(angle * 11 - seed * 0.2) +
      0.014 * Math.sin(angle * 17))
  );
}
