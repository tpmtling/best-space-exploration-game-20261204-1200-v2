// World generation: the wreck-field of the shattered Halcyon Ring.
// One seeded layout: the home station, fuel depots, unknown wrecks,
// loose salvage pods, drifting asteroids and the background starfield.

import { GAME, WORLD_W, WORLD_H, WRECK_NAMES, POD_VALUES } from './config.js';
import { mulberry32, pick, range } from './random.js';

function farFrom(rng, x, y, others, minDist) {
  return others.every((o) => Math.hypot(o.x - x, o.y - y) > minDist);
}

export function buildWorld(seed) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: rng() * WORLD_W,
      y: rng() * WORLD_H,
      r: 0.6 + rng() * 1.7,
      tw: rng() * Math.PI * 2,
    });
  }

  // Home station sits near the middle of the field; everything else keeps clear.
  const station = { x: 1600, y: 1000, r: 64, kind: 'station', name: GAME.stationName };
  const anchors = [station];

  const depots = [];
  for (let i = 0; i < 3; i++) {
    let x = 0;
    let y = 0;
    do {
      x = range(rng, 200, WORLD_W - 200);
      y = range(rng, 200, WORLD_H - 200);
    } while (!farFrom(rng, x, y, anchors, 420));
    const depot = { x, y, r: 34, kind: 'depot', name: `Fuel Depot ${['A', 'B', 'C'][i]}` };
    depots.push(depot);
    anchors.push(depot);
  }

  const wrecks = [];
  for (let i = 0; i < 9; i++) {
    let x = 0;
    let y = 0;
    do {
      x = range(rng, 160, WORLD_W - 160);
      y = range(rng, 160, WORLD_H - 160);
    } while (!farFrom(rng, x, y, anchors, 300));
    const roll = rng();
    const secret = roll < 0.45 ? 'cache' : roll < 0.72 ? 'tank' : roll < 0.88 ? 'mine' : 'drone';
    const wreck = {
      x, y, r: 30 + rng() * 14, kind: 'wreck', name: WRECK_NAMES[i],
      scanned: false, secret, revealed: false, spin: range(rng, -0.25, 0.25),
      angle: rng() * Math.PI * 2,
    };
    wrecks.push(wreck);
    anchors.push(wreck);
  }

  const pods = [];
  for (let i = 0; i < 26; i++) {
    let x = 0;
    let y = 0;
    do {
      x = range(rng, 120, WORLD_W - 120);
      y = range(rng, 120, WORLD_H - 120);
    } while (!farFrom(rng, x, y, anchors, 170));
    pods.push({
      x, y, r: 12, kind: 'pod', value: pick(rng, POD_VALUES),
      taken: false, bob: rng() * Math.PI * 2,
    });
  }

  const asteroids = [];
  for (let i = 0; i < 16; i++) {
    let x = 0;
    let y = 0;
    do {
      x = range(rng, 100, WORLD_W - 100);
      y = range(rng, 100, WORLD_H - 100);
    } while (!farFrom(rng, x, y, anchors, 260));
    const a = range(rng, 0, Math.PI * 2);
    asteroids.push({
      x, y, r: 18 + rng() * 26, kind: 'asteroid',
      vx: Math.cos(a) * range(rng, 6, 22), vy: Math.sin(a) * range(rng, 6, 22),
      spin: range(rng, -0.4, 0.4), angle: rng() * Math.PI * 2,
      bumps: [0.7, 1.0, 0.85, 1.15, 0.9].map((b) => b * (0.85 + rng() * 0.3)),
    });
  }

  return { seed, stars, station, depots, wrecks, pods, asteroids, time: 0 };
}

export function nearestUnknownWreck(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const w of world.wrecks) {
    if (w.scanned) continue;
    const d = Math.hypot(w.x - x, w.y - y);
    if (d < bestD) {
      bestD = d;
      best = w;
    }
  }
  return best;
}

export function nearestDock(world, x, y, maxDist) {
  const spots = [world.station, ...world.depots];
  let best = null;
  let bestD = maxDist;
  for (const s of spots) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}
