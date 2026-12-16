# Iron Caravan · Ticket 24

A short, standalone Three.js prologue set at Cinder Junction. The opening illustration is a visual reference. Gameplay uses original 3D geometry and an exported Blender locomotive.

From the hub root after installing the project dependencies, run

    node games/iron-caravan/build.mjs games/iron-caravan/opening.png Iron-Caravan.html
    node --test games/iron-caravan/signal.test.mjs

Open the resulting HTML in a WebGL 2 browser. It contains the artwork, locomotive and runtime and works offline. To regenerate the included locomotive, run the following from games/iron-caravan with Blender 4.3.2.

    blender -b -P wayfarer.py -- "$PWD/wayfarer.glb"

Use WASD or arrows to walk, drag to turn, E to interact and R to reset the view. Touch players can use the stick and action button. Walk to objective follows the current marker automatically. On the observation board, rotate pieces to carry power from 24 to either terminal. Reset restores the board. Stepping away preserves the current layout.

The medical choice affects dialogue. The selected terminal determines which evidence Mira uncovers. Both paths converge at berth 24. Reloading clears progress. Enter the sleeping car to search the desk, answer the hatch and learn who is travelling beneath the bunks. Glass Dunes is still future work.

## Hub and mobile

Run `npm run games` to build the hosted files, then `npm run db:arcade` against the intended local database. Launch from the featured section, `/play/iron-caravan` or directly at `/iron-caravan/index.html`. The production Vercel postbuild sync creates the catalog row unless PLAYFORGE_SYNC is off. The mobile sync copies the hosted game and its artwork into both shells.

## The Last Bell

Choose **Inspect Mira** to rotate the live character by dragging or by quarter turns. Cycle through face, equipment, boots and full body. Back restores the same skeleton to its gameplay position. **Story intro** plays three real-time camera shots and hands control to the player. Escape or Skip intro ends the sequence. Begin goes straight to the platform. Use M or the sound button to toggle the procedural Web Audio mix. Dialogue is captioned. The game makes no requests for audio.

## Proposed campaign direction

The setting is Earth. The Wayfarer is a mobile home base linking explorable districts. Only the Cinder Junction prologue and Berth 24 are playable here.

1. **Glass Dunes.** Follow an empty water train across a salt basin. Pick a route through a pump house, a buried orchard or an elevated maintenance line. Each leads to a different way into the same sealed cistern. A maintenance lift unlocks a shortcut home. First milestone includes a working save, travel back to the platform and a consequence for the infirmary or nursery choice.
2. **The Ledger Coast.** Bring Olin to the registry. Match the sound of each ticket punch to a station recording. Let the player question the clerk or trade a repair for access to the freight office. Crew members remember who received the water.
3. **Return Freight.** Discover why the system punches Mira's mother's ticket every night. The missing passengers live at stations that were erased from the public timetable. The bell is a warning from the operators of a hidden water line. Decide whether to publish the routes or preserve the refuge while taking over distribution. Revisit changed stations in the epilogue.

Use short skippable engine-driven scenes at arrivals and turning points. Keep ordinary conversations interactive, with captions and a dialogue history. Build one fully navigable district and measure performance on physical phones before extending the map. Recorded dialogue, performance capture, streaming districts and persistent world changes remain future work.
