# Knowledge Potion

Living top-down worlds that explain STEM. Each science is a **realm** with its own look, chosen from the menu at the top. Click a building, a road or a villager to read what it stands for.

**Slice 12** (this version): every realm is a map of the same size (3400 x 1900), and the IT buildings now show the story name above and what they stand for below, in a terminal-style monospace chip (`caption`). Cosmos was re-laid out as a map, with its four districts in the four corners.

**Slice 11**: the Cosmos district "The Life of a Star" (nebula, main-sequence star, red giant, white dwarf, supernova, with a recycling lane that brings the star's ash back to the nebula). The Companion Star is now blue and the Home planet has teal seas and amber land, so they differ from the Sun and from Earth.

**Slice 10**: the Cosmos district "Gravity and Black Holes": an animated black hole whose accretion disk of gas speeds up, heats up and vanishes at the horizon, a lane that bends around it like light does, and probes that keep a safe distance.

**Slice 9**: the Cosmos realm gets its own routes. Glowing flight lanes (transfer orbits drawn as arcs) link the Sun, Earth, Mars, Jupiter and a Space Station. Rockets, space probes and solar sails travel them instead of villagers, with sunlight, payloads, rock samples and radio signals as cargo.

**Slice 8**: the sixth IT district, artificial intelligence (a Library of examples, a Reading Room for training, an Oracle as the model, and a visitor who asks it questions), worked by the Librarian.

**Slice 7**: every IT topic is now an economic **branch**, like the production chains in Settlers. Each branch has its own worker, with his own look, and his own buildings. The Inventory (button at the top, or key `I`) shows which topic is which branch, and which branches are still only planned.

Realms: IT (six districts, finished), Cosmos (the Solar System, The Life of a Star, Gravity and Black Holes), and Physics and Biology (a themed ground and signposts that describe the planned chapters). Keys 1-4 change the realm.

## The IT branches

| Branch | Worker | Topic | What it stands for |
|---|---|---|---|
| 🧱 Stonemasonry | Stonemason | A web request | Cottage = client, Town Gate = load balancer, Mason's Yards = application servers, Quarry = database, scroll / stone block = request / response |
| 🏗️ Construction | Builder | Virtualisation | Manor / Steward's Tower / Guest Houses = physical server / hypervisor / virtual machines |
| 📯 Post and Couriers | Courier | Events | Workshops and a post office: producers, broker, consumers |
| ⛏️ Mining and Mint | Miner | Blockchain | The Mine = miners and the proof of work, Archives = nodes |
| 🌾 Farming and Rent | Farmer | Cloud computing | The Royal Estate = the provider, farms = rented virtual machines |
| 🧠 Libraries and Oracle | Librarian | Artificial intelligence | Library = training data, Reading Room = training (loss and correction), Oracle = the neural network, Visitor = user asking (inference) |
| 🥖 🎣 🪓 🏹 🔨 | Baker, fisher, woodcutter, hunter, smith | planned | Data pipelines, networks, observability, security, DevOps |

## Controls

| Action | Mouse | Touch | Keyboard |
|---|---|---|---|
| Move the map | drag | drag | arrow keys |
| Zoom | scroll wheel | pinch | `+` and `-` |
| Whole map | button | button | `0` |
| Jump to a district | district buttons at the top | district buttons | |
| Close a bubble | click the map or the x | tap the map | `Esc` |
| Inventory | the Inventory button | the Inventory button | `I` (`Esc` closes it) |

## Run it

Requires Node 20.19+ (or 22.12+).

```powershell
npm install
npm run dev        # http://localhost:5173
```

```powershell
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build locally
```

## Deploy to GitHub Pages

1. Push this folder to a GitHub repository (branch `main`).
2. In the repository: **Settings -> Pages -> Source: GitHub Actions**.
3. Every push to `main` builds and publishes the site (`.github/workflows/deploy.yml`).

The build uses relative asset paths (`base: './'`), so it works under any repository name.

## Where things are

```
src/camera.ts                the map camera: pan, zoom, inertia, fly-to
src/data/realms/<realm>/realm.json    name, icon, colour, ground theme and bubble headings of a realm
src/data/realms/<realm>/world.json    size of the realm's map (and ponds)
src/data/realms/<realm>/topics/*.json the content: one file per topic (district)
src/data/load.ts             loads, checks and merges every realm, finds the walking routes
src/scene.ts                 one realm drawn (ground, roads, buildings, villagers) with its own camera
src/world/themes.ts          the grounds of non-meadow realms (blueprint, night sky, cell interior)
src/data/validate.ts         the checks (and the error messages)
src/registry.ts              the building kinds and cargo kinds the engine can draw
src/world/                   drawing and animation (terrain, buildings, road, villager, cargo)
src/world/workers.ts         the worker professions: clothes, hats, tools, and the random skin, hair and beard of each person
src/ui/inventory.ts          the Inventory panel (cards for each branch)
src/ui/icons.ts              draws worker portraits and cargo icons into pictures for the Inventory
src/world/ground.ts          the painted grass (made on a canvas at start-up, no image files)
src/world/light.ts           the sunlight filter that shades the buildings (warm upper left, cool lower right)
src/world/paint.ts           small painting helpers (roof tiles, wall speckle)
src/ui/bubble.ts             the speech bubble (plain HTML)
src/main.ts                  wires everything together
```

## Adding a topic

Drop a new file into `src/data/realms/<realm>/topics/`. It is picked up automatically, and the dev server reloads on save.

```json
{
  "id": "my-topic",
  "order": 3,
  "title": "Shown on the district button",
  "branch": "stonemasonry",

  "buildings": [
    { "id": "well", "kind": "quarry", "label": "Stone well",
      "at": { "x": 600, "y": 250 },
      "info": { "title": "...", "term": "...", "story": "...", "science": "..." } }
  ],

  "roads": [
    { "id": "road-yard-well", "from": "yard", "to": "well",
      "via": [ { "x": 420, "y": 320 }, { "x": 420, "y": 250 } ],
      "info": { "title": "...", "term": "...", "story": "...", "science": "..." } }
  ],

  "flows": [
    { "id": "flow-water", "stops": ["yard", "well"],
      "cargoForward": "request", "cargoBack": "data",
      "worker": "mason", "speed": 100, "pauseMs": 1000, "workers": 2, "startDelayMs": 0,
      "info": { "title": "...", "term": "...", "story": "...", "science": "..." } }
  ]
}
```

- `order` sets the position in the district list; the map opens on the first one.
- `at` is a building's door. Roads start and end at doors; `via` lists the bends.
- `startDelayMs` makes a flow's first villager wait before setting off, so two flows don't walk in lockstep.
- A flow only lists its `stops` (building ids). The villager finds the roads between them, goes to the last stop and back, and rests at every stop.
- Buildings, roads and flows may refer to things from other topic files, so topics can connect to each other. Every `id` must be unique across all files.
- Mistakes show up as a message on the page that names the file and the field.
- `branch` (optional) is the id of a branch in the realm's `branches.json`. A flow's `worker` (optional) is a profession; if you leave it out, the worker of the topic's branch is used.
- New building looks and cargo looks are added in `src/registry.ts` plus a drawing function in `src/world/`.

## Adding a realm

1. Make a folder `src/data/realms/<name>/` with three things:
   - `realm.json`: `id` (the folder name), `title`, `order` (position in the menu), `icon`, `accent` (a `#rrggbb` colour for the menu and transition), `tagline`, `theme` (`ground`: `meadow`, `lab`, `space` or `cell`, and `background`) and `labels` (the two headings in the bubble, for example "In the cell" and "In biology").
   - `world.json`: `width`, `height` and `ponds` (use `[]` outside meadows).
   - `topics/*.json`: the same format as the IT topics.
2. That is all: the realm appears in the menu and gets key `1`-`9` by its order.
3. A new look for the ground: add a theme name in `src/registry.ts` and paint it in `src/world/themes.ts`.

## Adding a branch

Each realm may have a `branches.json`. It is the list shown in the Inventory:

```json
{ "branches": [
  { "id": "stonemasonry", "title": "Stonemasonry", "icon": "🧱", "worker": "mason",
    "summary": "One or two sentences in village words.",
    "concept": "What it teaches, in the science's words.",
    "status": "built", "goods": ["request", "data"] }
] }
```

- `status` is `built` (at least one topic has `"branch": "<id>"`) or `planned` (greyed out, nothing to open yet).
- To build a planned branch: write a topic with that `branch`, then change its status to `built`.
- `worker` is one of: citizen, mason, builder, courier, miner, farmer, clerk, baker, fisher, hunter, woodcutter, smith, librarian. A new profession is a new entry in `LOOKS` in `src/world/workers.ts` plus its name in `src/registry.ts`.
- Realms without workers (Physics, Cosmos, Biology) leave `worker` out and show the icon instead.

## Routes and movers in other realms

The road, the mover and the building look depend on the realm's ground theme and on the worker `kind`:

- `meadow` (IT): dirt roads, people walking. Each profession has a look (`PERSON_KINDS`).
- `space` (Cosmos): glowing flight lanes with direction chevrons. Movers are spacecraft (`CRAFT_KINDS`: `rocket`, `probe`, `sail`), which hover and flicker their engine instead of walking. Worlds are buildings of kind `star`, `planet`, `redplanet`, `gasgiant` and `station`, `blackhole` (an animated accretion disk), `bluestar`, `homeworld`, `nebula`, `redgiant`, `whitedwarf` and `supernova` (an explosion that repeats); each rests on a docking pad.
- To make a smooth arc between two worlds, give the road many `via` points along a curve (the Cosmos routes were made with a quadratic Bezier).
- A flow's `worker` may be a person or a craft. Craft appear in the Inventory like any other worker.

## Captions (the science name below a building)

A building may have a `caption`. Then its `label` (the story name) is drawn above the building and the caption is drawn below it, in a small monospace chip:

```json
{ "id": "cottage", "kind": "cottage", "label": "Cottage", "caption": "Client", "at": { "x": 150, "y": 470 }, "info": { } }
```

Without a caption the label stays below the building, as in Cosmos. Keep captions short (about 20 characters). Leave about 220 px between buildings stacked vertically, so the label of the lower one does not touch the caption of the upper one. The font is JetBrains Mono (loaded from Google Fonts in `index.html`) with fallbacks (`CODE_FONT` in `src/world/buildings.ts`).

## Map size

Every realm is a map of 3400 x 1900 (`world.json`), with its districts spread over it, so that the whole-map view (key `0`) looks like a map. Place a new district in a free area rather than making the world wider.
