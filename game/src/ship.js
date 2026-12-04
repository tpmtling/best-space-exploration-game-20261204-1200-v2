// The salvage tug: thrust, drift, braking and docking state.
// The ship never snaps to a heading; it flies on momentum, so every
// route is a decision about fuel against time.

import { GAME, WORLD_W, WORLD_H } from './config.js';

export function makeShip(x, y) {
  return {
    x, y, vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: GAME.fuelMax, hull: GAME.hullMax,
    cargo: 0, banked: 0, dockedAt: null, thrusting: false, invuln: 0,
  };
}

export function updateShip(ship, keys, dt) {
  if (ship.invuln > 0) ship.invuln -= dt;
  let ax = 0;
  let ay = 0;
  if (keys.up) ay -= 1;
  if (keys.down) ay += 1;
  if (keys.left) ax -= 1;
  if (keys.right) ax += 1;
  const len = Math.hypot(ax, ay);
  ship.thrusting = len > 0 && ship.fuel > 0 && !ship.dockedAt;
  if (ship.thrusting) {
    ax /= len;
    ay /= len;
    ship.vx += ax * GAME.thrust * dt;
    ship.vy += ay * GAME.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - dt * 2.6);
    ship.angle = Math.atan2(ship.vy, ship.vx);
  }
  // Gentle drag keeps the tug from drifting forever.
  const drag = Math.exp(-GAME.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  if (keys.brake && !ship.dockedAt) {
    const b = Math.exp(-GAME.brake * dt);
    ship.vx *= b;
    ship.vy *= b;
  }
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > GAME.maxSpeed) {
    ship.vx = (ship.vx / speed) * GAME.maxSpeed;
    ship.vy = (ship.vy / speed) * GAME.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The wreck-field is fenced by a soft boundary that nudges the tug back.
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_W - 40) { ship.x = WORLD_W - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_H - 40) { ship.y = WORLD_H - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }
}
