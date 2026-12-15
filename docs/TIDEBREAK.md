# Tidebreak: The Last Beacon — PlayForge 2.2

Tidebreak is a third-person Three.js action adventure. Iona follows a letter from her missing mother across a drowned city with Kest, a mechanical companion. Six finite chapters lead to a choice between releasing the city's voices and becoming their guardian.

## Included

- Six authored regional route layouts: the harbor, archive, orchard, furnace, sky causeway and beacon. Each has a different palette, objective and story beat.
- Free movement, orbit camera, jumping, energy-based dodge, three-hit blade combo and radial pulse.
- Melee, ranged and warden enemies; six guardians with telegraphed attacks and a second projectile phase.
- Signal restoration, archive retrieval, companion escort, warden combat and ordered lens objectives.
- Three difficulties, three upgrade tracks, checkpoints, 18 collectible memories, chapter replay and two endings.
- Keyboard, touch joystick/actions and standard gamepad controls. D-pad and A navigate menus.
- Original articulated character meshes, scenery, mechanical lighthouse, shader sea/sky, particles and synthesized audio. These assets are produced by the source modules; no stock art or remote asset URLs are needed.
- Device-local persistence. Progress is **not** synchronized to an account. No monetization or network service is required to play.

## Build and run

From the repository root:

```sh
npm ci
npm run games
npm run dev
```

Open `/tidebreak/index.html` directly or `/play/tidebreak` after `npm run db:arcade`. The production build packages the game before compiling Next.js. `public/tidebreak/game.js` is generated, not checked in. The game engine and its license are bundled locally.

```sh
node scripts/export-tidebreak.mjs
```

This creates `Tidebreak.html`, a standalone build containing the engine, CSS, procedural assets and license. Open it in a WebGL 2 browser. Browser rules for file-based local storage vary; the hosted build is preferable for reliable saved progress.

## Controls

| Action | Keyboard | Standard gamepad |
| --- | --- | --- |
| Move | WASD / arrows | Left stick |
| Camera | Drag, wheel to zoom | Right stick |
| Jump | Space | A |
| Dodge | Shift | B |
| Strike | J | X |
| Pulse | K | Y |
| Interact | E | Left shoulder |
| Pause | Escape | Start |
| Journal | Tab | Open from pause menu |

Touch controls appear when the browser reports a coarse pointer. Drag the world to orbit, and use the left joystick and right action buttons. Activate signals to set checkpoints. Return to the starting sanctuary to spend salvage.

## Validation

- `npm run test:tidebreak`: simulation tests for all six chapter gates/checkpoints, route connectivity, objective restrictions, combat, difficulty, movement, falls, upgrades and save validation.
- `CHROME_PATH=/path/to/chromium node scripts/check-tidebreak.mjs`: actual WebGL renders for all six regions, keyboard movement/pause, phone layout and touch jump. Captures go to ignored `dist/tidebreak-qa/`.
- `CHROME_PATH=/path/to/chromium node scripts/check-studio.mjs`: all 16 bundled Phaser games launch/pause; targeted checks cover puzzle progression, shooter waves, station levels and Horror's ending race.
- Playwright hub tests cover launch/restart, local cover loading, responsive layouts, leaderboard publication, authentication and Arena validation.

The browser harness uses software WebGL in this environment. It does not establish hardware frame-rate targets. Real iPhone/iPad/Android and Safari testing, physical-controller testing, balancing and longer human playthroughs are still required before declaring a production release. This is a stylized first 3D adventure release, not a claim of AAA graphics or perfect gameplay.

## Related hub changes

The game player now remounts the frame on restart, measures the actual header height, offers a direct local-game tab and falls back to theater mode if fullscreen is unavailable. Guests may revisit games without a local play-count lock. The native wrapper tolerates malformed saved lists and includes Tidebreak in its offline bundle. Emberbound is categorized as a mini game.

The games source is pinned to commit `854e09beb7700548406f9ee67bd3df8ff787ec4b`. That change prevents duplicate Horror endings, blocks loss callbacks after escape and adds a mobile Close note control. Mobile sync regenerates iOS/Android projects with version 2.2.0/build 22; store signing, device builds and publication remain separate release steps.

The dependency update moves Zod to 4.6.7 and source-map-js to 1.2.2 to resolve GHSA-mrhx-c7xc-m3w5 and GHSA-68fv-2mgg-jv7q. A clean production-dependency audit is useful evidence, not a complete application penetration test.

## Visual refinement — December 15, 2026

Tidebreak is classified as **Medium** and Emberbound as **Mini**. Catalog sync corrects existing rows as well as new installations, while retaining game IDs and player data. The new bundled cover has its own filename to avoid showing a cached image of the old models; customized covers are preserved.

This pass replaces the courier and guardians with shaped faces/helmets, fitted clothing, layered equipment, articulated knees/elbows and beveled accessories. Kest has segmented wings. Scenery now includes irregular layered shorelines, rooted branching trees, flagstone paving and individual arch stones. Procedural material variation, environment lighting and inexpensive contact shadows add surface detail and grounding. These remain stylized code-authored models, not a claim of finished cinematic character art.

Geometry checks cover valid vertices/normals, upward-facing island caps, floor clearance, guardian animation and companion parts. Static geometry is batched by local group for culling; model-owned geometry is disposed on chapter changes. Test low and high graphics on actual devices before setting performance claims.

The next large-game concept is [Iron Caravan](IRON_CARAVAN_PROPOSAL.md). It is a proposal, with a finished vertical slice required before expanding to full campaign production.
