// Starfall Salvage — tuning constants and fiction names.
// Everything the other modules need to agree on lives here and nowhere else.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 3200;
export const WORLD_H = 2000;

export const GAME = {
  title: 'STARFALL SALVAGE',
  shipName: 'Tug Kestrel',
  stationName: 'Waystation Nine',
  ringName: 'the Halcyon Ring',
  quota: 1500, // credits banked to win
  stormSeconds: 240, // the solar storm arrives when this hits zero
  cargoCapacity: 300,
  fuelMax: 100,
  hullMax: 100,
  thrust: 260, // px per second squared
  brake: 3.2, // velocity damping per second while braking
  drag: 0.12, // gentle space drag per second
  maxSpeed: 340,
  scanRange: 230,
  scanSeconds: 1.2,
  dockRange: 150,
  collectRange: 34,
  asteroidDamage: 14,
  mineDamage: 22,
  refuelRate: 26, // fuel per second while docked at a depot
  repairRate: 12, // hull per second while docked at the station
};

// Wreck identities: the names the scan log prints when a wreck is revealed.
export const WRECK_NAMES = [
  'MV Tallowmere', 'ISS Bramble', 'Freighter Gull', 'Ore Hauler Pike',
  'Survey Ship Lantern', 'Tanker Wexford', 'Courier Skylark', 'Barge Hollis',
  'Research Vessel Mire', 'Tug Anselm', 'Liner Corvina', 'Scout Vireo',
];

export const POD_VALUES = [40, 50, 60, 75, 90];
