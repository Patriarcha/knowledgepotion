import { Application, Container } from 'pixi.js';
import type { FederatedPointerEvent } from 'pixi.js';
import './style.css';
import { loadVillage } from './data/load';
import type { Info } from './types';
import { Bubble } from './ui/bubble';
import { createBuilding } from './world/buildings';
import { createRoad } from './world/road';
import { createTerrain } from './world/terrain';
import { createVillager } from './world/villager';

interface Selectable {
  setSelected(selected: boolean): void;
}

async function start(): Promise<void> {
  // Loaded here (not at import time) so a mistake in a JSON file shows up in the
  // error box below instead of only in the console.
  const village = loadVillage();
  const { width: W, height: H } = village.world;

  const app = new Application();
  await app.init({
    background: 0x2d5a27,
    resizeTo: window,
    antialias: true,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
  });
  document.getElementById('app')!.appendChild(app.canvas);

  // The whole village lives in `world`, which is scaled to fit the window.
  const world = new Container();
  app.stage.addChild(world);

  const layout = (): void => {
    const s = Math.min(app.screen.width / W, app.screen.height / H);
    world.scale.set(s);
    world.position.set((app.screen.width - W * s) / 2, (app.screen.height - H * s) / 2);
  };

  // --- Selection + bubble --------------------------------------------------
  const selectables = new Map<string, Selectable>();
  let selectedId: string | null = null;

  type Box = { left: number; top: number; right: number; bottom: number };
  let selectedBox: Box = { left: 0, top: 0, right: 0, bottom: 0 };

  // World-space box -> browser pixels (the world is uniformly scaled).
  const toClient = (b: Box): Box => {
    const a = world.toGlobal({ x: b.left, y: b.top });
    const z = world.toGlobal({ x: b.right, y: b.bottom });
    const r = app.canvas.getBoundingClientRect();
    return { left: r.left + a.x, top: r.top + a.y, right: r.left + z.x, bottom: r.top + z.y };
  };

  const deselect = (): void => {
    if (selectedId) selectables.get(selectedId)?.setSelected(false);
    selectedId = null;
    bubble.hide();
  };

  const bubble = new Bubble(document.getElementById('bubble')!, deselect);

  // `box` is what the bubble should avoid covering; defaults to the click point.
  const select = (id: string, info: Info, e: FederatedPointerEvent, box?: Box): void => {
    if (selectedId) selectables.get(selectedId)?.setSelected(false);
    selectedId = id;
    selectables.get(id)?.setSelected(true);
    const p = world.toLocal(e.global);
    selectedBox = box ?? { left: p.x, top: p.y - 30, right: p.x, bottom: p.y };
    bubble.show(info, toClient(selectedBox));
  };

  // --- Terrain -------------------------------------------------------------
  const { ground, props } = createTerrain({
    width: W,
    height: H,
    roads: village.roads.map((r) => r.points),
    keepClear: village.buildings.map((b) => ({ x: b.at.x, y: b.at.y - 40, rx: 170, ry: 130 })),
  });
  ground.eventMode = 'static';
  ground.on('pointertap', deselect);
  world.addChild(ground);

  // --- Roads (under everything that stands or walks) -----------------------
  const roadsLayer = new Container();
  for (const def of village.roads) {
    const road = createRoad(def, (e) => select(def.id, def.info, e));
    selectables.set(def.id, road);
    roadsLayer.addChild(road.view);
  }
  world.addChild(roadsLayer);

  // --- Things that stand or walk, depth-sorted by their y position ---------
  const entities = new Container();
  entities.sortableChildren = true;
  entities.addChild(...props);
  world.addChild(entities);

  const updaters: ((dt: number, time: number) => void)[] = [];

  for (const def of village.buildings) {
    const b = createBuilding(def, (e) => select(def.id, def.info, e, b.bounds));
    selectables.set(def.id, b);
    entities.addChild(b.view);
    updaters.push(b.update);
  }

  for (const flow of village.flows) {
    for (let i = 0; i < flow.workers; i++) {
      // Each worker is selectable on its own, but all show the flow's text.
      const key = `${flow.id}#${i}`;
      const v = createVillager(flow, i, (e) => select(key, flow.info, e));
      selectables.set(key, v);
      entities.addChild(v.view);
      updaters.push((dt) => v.update(dt));
    }
  }

  // --- Loop, resize, keyboard ----------------------------------------------
  let time = 0;
  app.ticker.add((ticker) => {
    const dt = Math.min(ticker.deltaMS / 1000, 0.1);
    time += dt;
    for (const u of updaters) u(dt, time);
  });

  const onResize = (): void => {
    layout();
    if (selectedId) bubble.move(toClient(selectedBox));
  };
  app.renderer.on('resize', onResize);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') deselect();
  });
  layout();
}

start().catch((err) => {
  console.error(err);
  // Show the reason on the page: most start-up failures are a typo in a JSON file.
  const box = document.createElement('pre');
  box.className = 'startup-error';
  box.textContent = `The village failed to start.\n\n${err instanceof Error ? err.message : String(err)}`;
  document.body.append(box);
});
