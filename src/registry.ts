// The things the engine knows how to draw. A topic file may only use these names.
// To add a new building or cargo look: add its name here, then draw it in
// world/buildings.ts (buildings) or world/cargo.ts (cargo).

export const BUILDING_KINDS = ['bakery', 'granary', 'cottage', 'gate', 'manor', 'tower', 'guesthouse', 'shop', 'postoffice', 'workshop', 'hall', 'archive', 'estate', 'guildhall', 'signpost'] as const;
export type BuildingKind = (typeof BUILDING_KINDS)[number];

export const CARGO_KINDS = ['request', 'data', 'cpu', 'resources', 'event', 'ack', 'tx', 'block', 'coin', 'usage'] as const;
export type Cargo = (typeof CARGO_KINDS)[number];

export const GROUND_THEMES = ['meadow', 'lab', 'space', 'cell'] as const;
export type GroundTheme = (typeof GROUND_THEMES)[number];
