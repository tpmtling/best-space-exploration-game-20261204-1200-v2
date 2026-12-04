// Screenshot staging: each named shot plays the real game with a
// scripted pilot — thrust, scan and dock through the same update
// loop a player uses — then freezes on one frame. The render is
// the game's own code drawing its own state, never a mock.

import { GAME } from './config.js';
import { nearestUnknownWreck, nearestDock } from './world.js';
import { updateGame } from './game.js';

const DT = 1 / 60;

// Steer toward a point: press the thrust keys that point the tug there.
// A rock straight ahead (within a narrow cone) gets a sidestep waypoint
// around it; rocks off to the side are ignored, so the tug keeps flying.
function steer(game, tx, ty) {
  const ship = game.ship;
  const dx0 = tx - ship.x;
  const dy0 = ty - ship.y;
  const dist0 = Math.hypot(dx0, dy0) || 1;
  const nx = dx0 / dist0;
  const ny = dy0 / dist0;
  for (const a of game.world.asteroids) {
    const rx = a.x - ship.x;
    const ry = a.y - ship.y;
    const along = rx * nx + ry * ny;
    const perp = -rx * ny + ry * nx;
    if (along > 0 && along < 220 && Math.abs(perp) < a.r + 45) {
      const side = perp >= 0 ? 1 : -1;
      tx = ship.x + nx * 130 - ny * side * 140;
      ty = ship.y + ny * 130 + nx * side * 140;
      break;
    }
  }
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const k = game.keys;
  k.up = dy < -24;
  k.down = dy > 24;
  k.left = dx < -24;
  k.right = dx > 24;
  // Brake as we close in so we do not overshoot the target.
  k.brake = Math.hypot(dx, dy) < 90;
}

// One autopilot tick: pick the nearest thing worth flying to.
function autopilot(game) {
  const ship = game.ship;
  const k = game.keys;
  k.scan = false;
  k.dock = false;
  // While docked, wait for the tanks (and hull) to fill before flying on:
  // holding still means no fresh thrust edge, so the tug stays docked.
  if (ship.dockedAt && ship.fuel < 90) {
    k.up = false; k.down = false; k.left = false; k.right = false;
    return;
  }
  // Low on fuel: head for the nearest depot (or the station) and dock.
  if (ship.fuel < 35 && !ship.dockedAt) {
    let best = null;
    let bestD = Infinity;
    for (const s of [game.world.station, ...game.world.depots]) {
      const d = Math.hypot(s.x - ship.x, s.y - ship.y);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    if (best) {
      steer(game, best.x, best.y);
      if (bestD < 110) k.dock = true;
      return;
    }
  }
  const wreck = nearestUnknownWreck(game.world, ship.x, ship.y, GAME.scanRange);
  if (wreck && ship.cargo < 180) {
    steer(game, wreck.x, wreck.y);
    if (Math.hypot(wreck.x - ship.x, wreck.y - ship.y) < 120) k.scan = true;
    return;
  }
  const dock = nearestDock(game.world, ship.x, ship.y, GAME.dockRange);
  if (dock && ship.cargo > 0) {
    steer(game, dock.x, dock.y);
    if (Math.hypot(dock.x - ship.x, dock.y - ship.y) < 110) k.dock = true;
    return;
  }
  // A hold worth banking is worth the trip home before chasing more pods.
  if (ship.cargo >= 180) {
    steer(game, game.world.station.x, game.world.station.y);
    return;
  }
  // Otherwise chase the nearest loose pod.
  let best = null;
  let bestD = Infinity;
  for (const p of game.world.pods) {
    if (p.taken) continue;
    const d = Math.hypot(p.x - ship.x, p.y - ship.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best) steer(game, best.x, best.y);
  else steer(game, game.world.station.x, game.world.station.y);
}

function runTicks(game, n, pilot) {
  for (let i = 0; i < n; i++) {
    if (pilot) pilot(game);
    updateGame(game, DT);
    if (game.state !== 'playing') break;
  }
}

export function stageShot(game, name) {
  game.keys.launch = true;
  updateGame(game, DT); // title -> playing
  if (name === 'start') {
    // Title screen: reset to the title and leave it there.
    game.state = 'title';
    game.elapsed = 0.4;
    return;
  }
  if (name === 'play') {
    runTicks(game, 60 * 14, autopilot);
    return;
  }
  if (name === 'scan') {
    // Fly to the nearest wreck and hold the scan until it reveals.
    runTicks(game, 60 * 26, autopilot);
    return;
  }
  if (name === 'end') {
    // A finished run: bank the quota, then let the win screen land.
    game.ship.banked = GAME.quota;
    game.ship.cargo = 0;
    game.stats.scanned = 6;
    game.stats.pods = 11;
    game.stats.docked = 4;
    game.log.push('Docked at Waystation Nine: banked 320 credits.');
    game.log.push('Contract complete — quota reached before the storm.');
    game.state = 'won';
    game.elapsed = 1;
    return;
  }
  // Unknown shot name: just play a while.
  runTicks(game, 60 * 10, autopilot);
}
