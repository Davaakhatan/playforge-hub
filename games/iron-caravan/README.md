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
