import type { BuildingKind, Cargo, GroundTheme, WorkerKind } from './registry';

export type { BuildingKind, Cargo, GroundTheme, WorkerKind };

export interface Point {
  x: number;
  y: number;
}

/** What the speech bubble shows when something is clicked. */
export interface Info {
  title: string;
  /** The real term this thing stands for (shown as a chip). */
  term: string;
  /** The explanation as a story, in the realm's picture language. */
  story: string;
  /** The same thing in the language of the science. */
  science: string;
}

// ---------------------------------------------------------------------------
// Shapes of the JSON files (src/data/realms/<realm>/realm.json, world.json and topics/*.json)
// ---------------------------------------------------------------------------

export interface Pond {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export interface WorldDef {
  width: number;
  height: number;
  ponds: Pond[];
}

/** A rectangle in world coordinates. */
export interface Bounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface BuildingDef {
  id: string;
  kind: BuildingKind;
  /** The name in the story, drawn above the building. */
  label: string;
  /** Optional short name of what it stands for (the science), drawn below the building as a chip. */
  caption?: string;
  /** Ground contact point = the door. Roads start and end here. */
  at: Point;
  info: Info;
}

/** A road connects two buildings; `via` are the bends in between. */
export interface RoadDef {
  id: string;
  from: string;
  to: string;
  via: Point[];
  info: Info;
}

/**
 * A villager route. `stops` are building ids, visited in order and then in
 * reverse. The villager finds the roads between stops by itself.
 */
export interface FlowDef {
  id: string;
  stops: string[];
  /** What is carried while walking along `stops` in order... */
  cargoForward: Cargo;
  /** ...and while walking back. */
  cargoBack: Cargo;
  pauseMs: number;
  /** Wait before the first villager sets off (later workers add their own delay). */
  startDelayMs: number;
  speed: number;
  /** How many villagers walk this flow. */
  workers: number;
  /** Their profession. Default: the worker of the topic's branch. */
  worker?: WorkerKind;
  info: Info;
}

export interface TopicDef {
  id: string;
  title: string;
  /** Position in the district list (lowest first). The first one is where the map opens. */
  order: number;
  /** The economic branch this topic belongs to (an id from branches.json). */
  branch?: string;
  buildings: BuildingDef[];
  roads: RoadDef[];
  flows: FlowDef[];
}

// ---------------------------------------------------------------------------
// What the engine works with after loading: everything resolved to coordinates.
// ---------------------------------------------------------------------------

export interface Road extends RoadDef {
  /** Door of `from`, then `via`, then door of `to`. */
  points: Point[];
}

export interface Flow extends FlowDef {
  /** Resolved: never empty. */
  worker: WorkerKind;
  /** The full walking path through all stops. */
  path: Point[];
  /** Distance along `path` at which each stop is reached. */
  stopAt: number[];
}

/** A realm is one science with its own look: IT, physics, cosmos, biology... */
export interface RealmMeta {
  /** Must equal the name of its folder. */
  id: string;
  title: string;
  /** Position in the top menu (lowest first). The first realm is where the app opens. */
  order: number;
  icon: string;
  /** "#rrggbb": colours the menu and the transition. */
  accent: string;
  tagline: string;
  theme: { ground: GroundTheme; background: string };
  /** Headings in the speech bubble. */
  labels: { story: string; science: string };
}

/** An economic branch, like a production chain in Settlers: its own workers, buildings and goods. */
export interface BranchDef {
  id: string;
  title: string;
  icon: string;
  /** The profession that works in it. */
  worker?: WorkerKind;
  /** What the branch does in the village. */
  summary: string;
  /** What it teaches. */
  concept: string;
  status: 'built' | 'planned';
  /** Goods the villagers carry in it. */
  goods: Cargo[];
}

export interface Branch extends BranchDef {
  /** Topics (districts) that belong to it. */
  topics: { id: string; title: string }[];
}

export interface RealmData {
  meta: RealmMeta;
  world: WorldDef;
  /** `bounds` frames a topic's buildings; used by the camera to fly to it. */
  topics: { id: string; title: string; bounds: Bounds; branch?: string }[];
  branches: Branch[];
  buildings: BuildingDef[];
  roads: Road[];
  flows: Flow[];
}
