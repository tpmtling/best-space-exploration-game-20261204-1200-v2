// Starfall Salvage — bootstrap: canvas, game loop, and the
// ?shot= staging hook the screenshots are taken through.

import { VIEW_W, VIEW_H } from './config.js';
import { makeGame, updateGame } from './game.js';
import { drawGame } from './render.js';
import { bindKeyboard } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');
const game = makeGame(seed);
bindKeyboard(game.keys, window);

const status = document.getElementById('status');
function announce() {
  const ship = game.ship;
  status.textContent =
    `${game.state}. Fuel ${Math.round(ship.fuel)}, hull ${Math.round(ship.hull)}, ` +
    `cargo ${ship.cargo}, banked ${ship.banked}. Storm in ${Math.ceil(game.stormLeft)} seconds.`;
}

if (shot) {
  // Screenshot mode: stage the named moment, draw it once, stop.
  stageShot(game, shot);
  drawGame(ctx, game);
  announce();
  document.title = `Starfall Salvage — ${shot}`;
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    updateGame(game, dt);
    drawGame(ctx, game);
    announce();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
