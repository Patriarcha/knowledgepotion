import type { BuildingKind, Cargo } from './registry';

export type { BuildingKind, Cargo };

export interface Point {
  x: number;
  y: number;
}

/** What the speech bubble shows when something is clicked. */
export interface Info {
  title: string;
  /** The real IT term this thing stands for. */
  itTerm: string;
  /** The explanation in village language. */
  village: string;
  /** The same thing in IT language. */
  it: string;
}

// ---------------------------------------------------------------------------
// Shapes of the JSON files (src/data/world.json and src/data/topics/*.json)
// ---------------------------------------------------------------------------

export interface WorldDef {
  width: number;
  height: number;
}

export interface BuildingDef {
  id: string;
  kind: BuildingKind;
  label: string;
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
  info: Info;
}

export interface TopicDef {
  id: string;
  title: string;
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
  /** The full walking path through all stops. */
  path: Point[];
  /** Distance along `path` at which each stop is reached. */
  stopAt: number[];
}

export interface Village {
  world: WorldDef;
  topics: { id: string; title: string }[];
  buildings: BuildingDef[];
  roads: Road[];
  flows: Flow[];
}
