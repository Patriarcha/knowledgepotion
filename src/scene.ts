import { Container, Graphics } from 'pixi.js';
import type { FederatedPointerEvent } from 'pixi.js';
import { Camera } from './camera';
import type { Bounds, Info, RealmData } from './types';
import { hexToNumber } from './util';
import { createBuilding } from './world/buildings';
import { createRoad, createVerge } from './world/road';
import { createTerrain } from './world/terrain';
import { createVillager } from './world/villager';

export interface Selectable {
  setSelected(selected: boolean): void;
}

export interface SceneHooks {
  /** Something in the scene was tapped. `box` (world units) is what the bubble should avoid covering. */
  onSelect(scene: Scene, id: string, info: Info, e: FederatedPointerEvent, box?: Bounds): void;
  /** The empty ground was tapped. */
  onBackgroundTap(scene: Scene): void;
}

/**
 * One realm, drawn: its ground, roads, buildings and villagers, with a camera of its own
 * (so every realm remembers where you were). `host` is what the realm transition moves around.
 */
export class Scene {
  /** Wrapper that is scaled and masked during a realm change. Local coordinates = screen pixels. */
  readonly host = new Container();
  /** Moved and scaled by the camera. */
  readonly world = new Container();
  readonly camera: Camera;
  readonly selectables = new Map<string, Selectable>();

  private updaters: ((dt: number, time: number) => void)[] = [];
  private backdrop = new Graphics();

  constructor(
    readonly data: RealmData,
    canvas: HTMLCanvasElement,
    private screen: () => { width: number; height: number },
    hooks: SceneHooks,
  ) {
    const { width: W, height: H } = data.world;

    // The realm's own colour, behind the map (visible past its edges).
    this.backdrop.rect(-8000, -8000, 20000, 20000).fill(hexToNumber(data.meta.theme.background));
    this.host.addChild(this.backdrop, this.world);

    this.camera = new Camera(canvas, this.world, { width: W, height: H }, screen);
    this.camera.enabled = false;

    // --- Terrain ---
    const terrain = createTerrain({
      theme: data.meta.theme.ground,
      width: W,
      height: H,
      ponds: data.world.ponds,
      roads: data.roads.map((r) => r.points),
      keepClear: data.buildings.map((b) => ({ x: b.at.x, y: b.at.y - 10, rx: 190, ry: 170 })),
    });
    terrain.ground.eventMode = 'static';
    terrain.ground.on('pointertap', () => {
      if (!this.camera.dragged) hooks.onBackgroundTap(this);
    });
    this.world.addChild(terrain.ground);
    if (terrain.animate) this.updaters.push((_dt, time) => terrain.animate!(time));

    // --- Roads (under everything that stands or walks) ---
    const roadsLayer = new Container();
    for (const def of data.roads) {
      const road = createRoad(def, (e) => hooks.onSelect(this, def.id, def.info, e), data.meta.theme.ground);
      this.selectables.set(def.id, road);
      roadsLayer.addChild(road.view);
    }
    this.world.addChild(roadsLayer);
    if (data.meta.theme.ground === 'meadow') this.world.addChild(createVerge(data.roads));

    // --- Things that stand or walk, depth-sorted by their y position ---
    const entities = new Container();
    entities.sortableChildren = true;
    for (const prop of terrain.props) entities.addChild(prop);
    this.world.addChild(entities);

    for (const def of data.buildings) {
      const b = createBuilding(def, (e) => hooks.onSelect(this, def.id, def.info, e, b.bounds));
      this.selectables.set(def.id, b);
      entities.addChild(b.view);
      this.updaters.push(b.update);
    }

    for (const flow of data.flows) {
      for (let i = 0; i < flow.workers; i++) {
        // Each worker is selectable on its own, but all show the flow's text.
        const key = `${flow.id}#${i}`;
        const v = createVillager(flow, i, (e) => hooks.onSelect(this, key, flow.info, e));
        this.selectables.set(key, v);
        entities.addChild(v.view);
        this.updaters.push((dt) => v.update(dt));
      }
    }

    this.layout();
  }

  /** Called when the window size changes: scaling for the realm change happens around the screen centre. */
  layout(): void {
    const s = this.screen();
    this.host.pivot.set(s.width / 2, s.height / 2);
    this.host.position.set(s.width / 2, s.height / 2);
    this.camera.onResize();
  }

  /** Frame the first district. */
  frameFirstTopic(): void {
    const { width, height } = this.data.world;
    this.camera.fitBounds(this.data.topics[0]?.bounds ?? { left: 0, top: 0, right: width, bottom: height }, true);
    this.camera.update(0);
  }

  /** Advances villagers and camera. Returns true if the view moved. */
  update(dt: number, time: number): boolean {
    for (const u of this.updaters) u(dt, time);
    return this.camera.update(dt);
  }
}
