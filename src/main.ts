import { Application, Container } from 'pixi.js';
import type { FederatedPointerEvent } from 'pixi.js';
import './style.css';
import { Camera } from './camera';
import { loadVillage } from './data/load';
import type { Info } from './types';
import { Bubble } from './ui/bubble';
import { createBuilding } from './world/buildings';
import { createRoad, createVerge } from './world/road';
import { createTerrain } from './world/terrain';
import { setTextResolution, textResolutionFor } from './world/text';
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

  // The whole village lives in `world`; the camera moves and scales it.
  const world = new Container();
  app.stage.addChild(world);

  const camera = new Camera(app.canvas, world, { width: W, height: H }, () => app.screen);
  const pixelRatio = window.devicePixelRatio || 1;
  let textRes = textResolutionFor(1, pixelRatio);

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
    if (camera.dragged) return; // the pointer was dragging the map, not tapping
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
    ponds: village.world.ponds,
    roads: village.roads.map((r) => r.points),
    keepClear: village.buildings.map((b) => ({ x: b.at.x, y: b.at.y - 40, rx: 170, ry: 130 })),
  });
  ground.eventMode = 'static';
  ground.on('pointertap', () => {
    if (!camera.dragged) deselect();
  });
  world.addChild(ground);

  // --- Roads (under everything that stands or walks) -----------------------
  const roadsLayer = new Container();
  for (const def of village.roads) {
    const road = createRoad(def, (e) => select(def.id, def.info, e));
    selectables.set(def.id, road);
    roadsLayer.addChild(road.view);
  }
  world.addChild(roadsLayer);
  world.addChild(createVerge(village.roads));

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

  // --- Camera controls -----------------------------------------------------
  const topicsNav = document.getElementById('topics')!;
  for (const t of village.topics) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = t.title;
    btn.addEventListener('click', () => camera.fitBounds(t.bounds));
    topicsNav.append(btn);
  }
  document.getElementById('zoom-in')!.addEventListener('click', () => camera.zoomBy(1.6));
  document.getElementById('zoom-out')!.addEventListener('click', () => camera.zoomBy(1 / 1.6));
  document.getElementById('zoom-fit')!.addEventListener('click', () => camera.fitWorld());

  const STEP = 140;
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    switch (e.key) {
      case 'Escape': deselect(); break;
      case 'ArrowLeft': camera.moveBy(-STEP, 0); break;
      case 'ArrowRight': camera.moveBy(STEP, 0); break;
      case 'ArrowUp': camera.moveBy(0, -STEP); break;
      case 'ArrowDown': camera.moveBy(0, STEP); break;
      case '+': case '=': camera.zoomBy(1.4); break;
      case '-': case '_': camera.zoomBy(1 / 1.4); break;
      case '0': camera.fitWorld(); break;
      default: return;
    }
    e.preventDefault();
  });

  // --- Loop ----------------------------------------------------------------
  let time = 0;
  app.ticker.add((ticker) => {
    const dt = Math.min(ticker.deltaMS / 1000, 0.1);
    time += dt;
    for (const u of updaters) u(dt, time);

    const moved = camera.update(dt);
    if (moved && selectedId) bubble.move(toClient(selectedBox)); // the bubble follows the map
    if (!moved) {
      // Re-sharpen text once the view has settled.
      const wanted = textResolutionFor(camera.zoom, pixelRatio);
      if (wanted !== textRes) {
        textRes = wanted;
        setTextResolution(wanted);
      }
    }
  });

  app.renderer.on('resize', () => {
    camera.onResize();
    if (selectedId) bubble.move(toClient(selectedBox));
  });

  // Start framed on the first district.
  camera.fitBounds(village.topics[0]?.bounds ?? { left: 0, top: 0, right: W, bottom: H }, true);
  camera.update(0);
  textRes = textResolutionFor(camera.zoom, pixelRatio);
  setTextResolution(textRes);
}

start().catch((err) => {
  console.error(err);
  // Show the reason on the page: most start-up failures are a typo in a JSON file.
  const box = document.createElement('pre');
  box.className = 'startup-error';
  box.textContent = `The village failed to start.\n\n${err instanceof Error ? err.message : String(err)}`;
  document.body.append(box);
});
