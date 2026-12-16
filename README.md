# Knowledge Potion Village

A living top-down village that explains IT. Click a building, the road or the villager to read what it stands for.

**Slice 3** (this version): a map you can move and zoom, with two districts: the "web request" story and virtualisation.

| Village | IT |
|---|---|
| Cottage | Client (browser or app) |
| Town Gate | Load balancer |
| Bakery 1 and 2 | Application servers |
| Granary | Database |
| Roads | Internet, internal network, database network, virtual network |
| Manor / Steward's Tower / Guest Houses | Physical server / hypervisor / virtual machines |
| Villager with a scroll / a sack | Request / response |

## Controls

| Action | Mouse | Touch | Keyboard |
|---|---|---|---|
| Move the map | drag | drag | arrow keys |
| Zoom | scroll wheel | pinch | `+` and `-` |
| Whole map | button | button | `0` |
| Jump to a district | district buttons at the top | district buttons | |
| Close a bubble | click the map or the x | tap the map | `Esc` |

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
src/data/world.json          size of the world and its ponds
src/data/topics/*.json       the village content: one file per topic
src/data/load.ts             loads, checks and merges the topic files, finds the walking routes
src/data/validate.ts         the checks (and the error messages)
src/registry.ts              the building kinds and cargo kinds the engine can draw
src/world/                   drawing and animation (terrain, buildings, road, villager, cargo)
src/world/ground.ts          the painted grass (made on a canvas at start-up, no image files)
src/world/light.ts           the sunlight filter that shades the buildings (warm upper left, cool lower right)
src/world/paint.ts           small painting helpers (roof tiles, wall speckle)
src/ui/bubble.ts             the speech bubble (plain HTML)
src/main.ts                  wires everything together
```

## Adding a topic

Drop a new file into `src/data/topics/`. It is picked up automatically, and the dev server reloads on save.

```json
{
  "id": "my-topic",
  "order": 3,
  "title": "Shown on the district button",

  "buildings": [
    { "id": "well", "kind": "granary", "label": "Well",
      "at": { "x": 600, "y": 250 },
      "info": { "title": "...", "itTerm": "...", "village": "...", "it": "..." } }
  ],

  "roads": [
    { "id": "road-bakery-well", "from": "bakery", "to": "well",
      "via": [ { "x": 420, "y": 320 }, { "x": 420, "y": 250 } ],
      "info": { "title": "...", "itTerm": "...", "village": "...", "it": "..." } }
  ],

  "flows": [
    { "id": "flow-water", "stops": ["bakery", "well"],
      "cargoForward": "request", "cargoBack": "data",
      "speed": 100, "pauseMs": 1000, "workers": 2, "startDelayMs": 0,
      "info": { "title": "...", "itTerm": "...", "village": "...", "it": "..." } }
  ]
}
```

- `order` sets the position in the district list; the map opens on the first one.
- `at` is a building's door. Roads start and end at doors; `via` lists the bends.
- `startDelayMs` makes a flow's first villager wait before setting off, so two flows don't walk in lockstep.
- A flow only lists its `stops` (building ids). The villager finds the roads between them, goes to the last stop and back, and rests at every stop.
- Buildings, roads and flows may refer to things from other topic files, so topics can connect to each other. Every `id` must be unique across all files.
- Mistakes show up as a message on the page that names the file and the field.
- New building looks and cargo looks are added in `src/registry.ts` plus a drawing function in `src/world/`.
