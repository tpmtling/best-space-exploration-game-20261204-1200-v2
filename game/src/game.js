// Starfall Salvage — the game itself: states, scanning, docking,
// collecting, collisions, the storm clock and the discovery log.

import { GAME } from './config.js';
import { mulberry32 } from './random.js';
import { buildWorld, nearestUnknownWreck, nearestDock } from './world.js';
import { makeShip, updateShip } from './ship.js';
import { makeKeys, consumeEdgeKeys } from './input.js';

export function makeGame(seed) {
  const world = buildWorld(seed);
  const ship = makeShip(world.station.x + 140, world.station.y + 40);
  return {
    seed, world, ship, keys: makeKeys(),
    state: 'title', // title | playing | paused | won | lost
    rng: mulberry32(seed),
    stormLeft: GAME.stormSeconds,
    scanTarget: null, scanProgress: 0,
    log: [
      `Salvage contract accepted — bank ${GAME.quota} credits before the storm.`,
      `Launch from ${GAME.stationName}. Scan wrecks, haul pods, watch your fuel.`,
    ],
    stats: { scanned: 0, pods: 0, docked: 0, hits: 0 },
    loseReason: '',
    elapsed: 0,
    message: '',
    messageAt: 0,
    prevKeys: null, // the previous tick's thrust keys, for undock edges
  };
}

function addLog(game, text) {
  game.log.push(text);
  if (game.log.length > 6) game.log.shift();
}

function flash(game, text) {
  game.message = text;
  game.messageAt = game.elapsed;
}

function revealWreck(game, wreck) {
  const ship = game.ship;
  wreck.scanned = true;
  wreck.revealed = true;
  game.stats.scanned++;
  if (wreck.secret === 'cache') {
    const value = 120 + Math.floor(game.rng() * 100);
    const room = GAME.cargoCapacity - ship.cargo;
    const got = Math.min(value, room);
    ship.cargo += got;
    addLog(game, `Scanned ${wreck.name}: salvage cache, +${got} cargo.`);
    flash(game, `Salvage cache +${got}`);
  } else if (wreck.secret === 'tank') {
    ship.fuel = Math.min(GAME.fuelMax, ship.fuel + 45);
    addLog(game, `Scanned ${wreck.name}: intact fuel tank, +45 fuel.`);
    flash(game, 'Fuel tank siphoned +45');
  } else if (wreck.secret === 'mine') {
    ship.hull = Math.max(0, ship.hull - GAME.mineDamage);
    game.stats.hits++;
    addLog(game, `Scanned ${wreck.name}: a live mine! Hull -${GAME.mineDamage}.`);
    flash(game, `Mine blast! Hull -${GAME.mineDamage}`);
  } else {
    // A derelict drone wakes and drifts off, dropping a pod in its wake.
    wreck.secret = 'drone';
    game.world.pods.push({
      x: wreck.x + 40, y: wreck.y - 30, r: 12, kind: 'pod',
      value: 60, taken: false, bob: 0,
    });
    addLog(game, `Scanned ${wreck.name}: derelict drone — it dropped a pod.`);
    flash(game, 'Derelict drone dropped a pod');
  }
}

function dockAt(game, spot) {
  const ship = game.ship;
  ship.dockedAt = spot;
  ship.vx = 0;
  ship.vy = 0;
  game.stats.docked++;
  if (spot.kind === 'station') {
    if (ship.cargo > 0) {
      ship.banked += ship.cargo;
      addLog(game, `Docked at ${spot.name}: banked ${ship.cargo} credits.`);
      flash(game, `Banked ${ship.cargo} credits`);
      ship.cargo = 0;
    } else {
      addLog(game, `Docked at ${spot.name}: hold empty, nothing to bank.`);
    }
  } else {
    addLog(game, `Docked at ${spot.name}: refuelling…`);
  }
}

export function updateGame(game, dt) {
  const ship = game.ship;
  const keys = game.keys;
  // Snapshot this tick's thrust keys for next tick's undock edge.
  const prev = game.prevKeys || { up: false, down: false, left: false, right: false };
  game.prevKeys = { up: keys.up, down: keys.down, left: keys.left, right: keys.right };
  game.elapsed += dt;

  if (game.state === 'title') {
    if (keys.launch) game.state = 'playing';
    consumeEdgeKeys(keys);
    return;
  }
  if (game.state === 'won' || game.state === 'lost') {
    if (keys.restart) {
      const fresh = makeGame(game.seed);
      Object.assign(game, fresh);
    }
    consumeEdgeKeys(keys);
    return;
  }
  if (keys.pause) {
    game.state = game.state === 'paused' ? 'playing' : 'paused';
    consumeEdgeKeys(keys);
    return;
  }
  if (game.state === 'paused') {
    consumeEdgeKeys(keys);
    return;
  }

  // Storm clock: the deadline that makes every route a decision.
  game.stormLeft -= dt;
  if (game.stormLeft <= 0) {
    game.stormLeft = 0;
    if (ship.banked >= GAME.quota) {
      game.state = 'won';
    } else {
      game.state = 'lost';
      game.loseReason = `The storm hit with only ${ship.banked} of ${GAME.quota} credits banked.`;
    }
    consumeEdgeKeys(keys);
    return;
  }

  // Docked: refuel, repair, bank — and undock with any thrust key.
  if (ship.dockedAt) {
    const spot = ship.dockedAt;
    if (spot.kind === 'depot') {
      ship.fuel = Math.min(GAME.fuelMax, ship.fuel + GAME.refuelRate * dt);
    } else {
      ship.fuel = Math.min(GAME.fuelMax, ship.fuel + GAME.refuelRate * 0.6 * dt);
      ship.hull = Math.min(GAME.hullMax, ship.hull + GAME.repairRate * dt);
    }
    // Undock only on a freshly pressed direction: holding the same keys
    // that flew you in keeps you docked while the tanks fill.
    const undockPressed =
      (keys.up && !prev.up) || (keys.down && !prev.down) ||
      (keys.left && !prev.left) || (keys.right && !prev.right);
    if (undockPressed) {
      ship.dockedAt = null;
      addLog(game, `Undocked from ${spot.name}.`);
    }
    consumeEdgeKeys(keys);
    return;
  }

  updateShip(ship, keys, dt);
  game.world.time += dt;

  // Asteroids drift and spin; a hit costs hull and shoves the tug away.
  for (const a of game.world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.angle += a.spin * dt;
    if (a.x < 60 || a.x > 3140) a.vx *= -1;
    if (a.y < 60 || a.y > 1940) a.vy *= -1;
    const d = Math.hypot(a.x - ship.x, a.y - ship.y);
    if (d < a.r + 16 && ship.invuln <= 0) {
      ship.invuln = 1.5; // one rock cannot hit twice in a row
      const push = Math.atan2(ship.y - a.y, ship.x - a.x);
      ship.vx += Math.cos(push) * 190;
      ship.vy += Math.sin(push) * 190;
      ship.hull = Math.max(0, ship.hull - GAME.asteroidDamage);
      game.stats.hits++;
      addLog(game, `Asteroid strike! Hull -${GAME.asteroidDamage}.`);
      flash(game, `Asteroid strike! Hull -${GAME.asteroidDamage}`);
      // Nudge the tug clear so one rock cannot hit twice in a row.
      ship.x += Math.cos(push) * (a.r + 20 - d);
      ship.y += Math.sin(push) * (a.r + 20 - d);
    }
  }

  // Salvage pods: fly over them to scoop them into the hold.
  for (const p of game.world.pods) {
    if (p.taken) continue;
    p.bob += dt;
    if (Math.hypot(p.x - ship.x, p.y - ship.y) < GAME.collectRange) {
      if (ship.cargo + p.value <= GAME.cargoCapacity) {
        p.taken = true;
        ship.cargo += p.value;
        game.stats.pods++;
        addLog(game, `Salvage pod scooped: +${p.value} cargo.`);
      } else {
        flash(game, 'Hold full — dock at the station to bank');
      }
    }
  }

  // Scanning: hold E near an unknown wreck to reveal what it hides.
  const wreck = nearestUnknownWreck(game.world, ship.x, ship.y, GAME.scanRange);
  if (keys.scan && wreck) {
    if (game.scanTarget !== wreck) {
      game.scanTarget = wreck;
      game.scanProgress = 0;
    }
    game.scanProgress += dt / GAME.scanSeconds;
    if (game.scanProgress >= 1) {
      revealWreck(game, wreck);
      game.scanTarget = null;
      game.scanProgress = 0;
    }
  } else {
    game.scanTarget = null;
    game.scanProgress = 0;
  }

  // Docking: press F near the station or a fuel depot.
  const dock = nearestDock(game.world, ship.x, ship.y, GAME.dockRange);
  if (keys.dock && dock) dockAt(game, dock);

  // Stranded with no fuel and no dock in reach is the end of the run.
  if (ship.fuel <= 0) {
    const near = nearestDock(game.world, ship.x, ship.y, 400);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (!near && speed < 12) {
      game.state = 'lost';
      game.loseReason = 'Out of fuel, adrift in the wreck-field.';
    }
  }
  if (ship.hull <= 0) {
    game.state = 'lost';
    game.loseReason = 'Hull breached — the Kestrel broke apart.';
  }
  if (ship.banked >= GAME.quota) {
    game.state = 'won';
  }

  consumeEdgeKeys(keys);
}

export function promptFor(game) {
  if (game.state !== 'playing') return '';
  const ship = game.ship;
  if (ship.dockedAt) return 'Docked — thrust to undock';
  const wreck = nearestUnknownWreck(game.world, ship.x, ship.y, GAME.scanRange);
  if (wreck) return 'Hold E to scan the wreck';
  const dock = nearestDock(game.world, ship.x, ship.y, GAME.dockRange);
  if (dock) return `Press F to dock at ${dock.name}`;
  if (ship.fuel < 25) return 'Fuel low — find a depot';
  if (ship.cargo >= GAME.cargoCapacity) return 'Hold full — dock at Waystation Nine';
  return '';
}
