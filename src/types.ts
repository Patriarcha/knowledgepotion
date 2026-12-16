// Slice 0 data model. In Slice 1 these shapes are loaded from JSON files.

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

export type BuildingKind = 'bakery' | 'granary';

export interface BuildingDef {
  id: string;
  kind: BuildingKind;
  label: string;
  /** Ground contact point = the door. Roads end here. */
  position: Point;
  info: Info;
}

export interface RoadDef {
  id: string;
  points: Point[];
  info: Info;
}

export type Cargo = 'request' | 'data';

/** A villager that walks a road back and forth, carrying something. */
export interface FlowDef {
  id: string;
  roadId: string;
  cargoForward: Cargo;
  cargoBack: Cargo;
  pauseMs: number;
  speed: number;
  info: Info;
}

export interface VillageDef {
  world: { width: number; height: number };
  buildings: BuildingDef[];
  roads: RoadDef[];
  flows: FlowDef[];
}
