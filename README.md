# Knowledge Potion Village

A living top-down village that explains IT. Click a building, the road or the villager to read what it stands for.

**Slice 0** (this version): one road, two buildings, one villager.

| Village | IT |
|---|---|
| Bakery | Application server |
| Granary | Database |
| Road | Network |
| Villager with a scroll / a sack | Request / response |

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
src/data/village.ts     the village as data: buildings, roads, villagers, bubble texts
src/types.ts            the shapes of that data
src/world/              drawing and animation (terrain, buildings, road, villager)
src/ui/bubble.ts        the speech bubble (plain HTML)
src/main.ts             wires everything together
```

To change a text in a bubble, edit `src/data/village.ts`. Slice 1 moves this data into JSON files so a new topic is a new file.
