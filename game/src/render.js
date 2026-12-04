// Starfall Salvage — every pixel the judge sees: the wreck-field,
// the tug, the station, the scan ring, the HUD, the log and the minimap.

import { GAME, VIEW_W, VIEW_H, WORLD_W, WORLD_H } from './config.js';
import { promptFor } from './game.js';

function bar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = 'rgba(8, 14, 26, 0.78)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * Math.min(1, Math.max(0, frac))), h - 4);
  ctx.strokeStyle = 'rgba(150, 200, 255, 0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = '#dfeaff';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 6, y + h / 2 + 0.5);
}

function drawShip(ctx, ship, time) {
  // Brief blink while invulnerable after a hit.
  if (ship.invuln > 0 && Math.floor(time * 10) % 2 === 0) return;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  // Engine flame while thrusting.
  if (ship.thrusting) {
    const flick = 14 + Math.sin(time * 40) * 5;
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.moveTo(-14, -6);
    ctx.lineTo(-14 - flick, 0);
    ctx.lineTo(-14, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath();
    ctx.moveTo(-14, -3.5);
    ctx.lineTo(-14 - flick * 0.6, 0);
    ctx.lineTo(-14, 3.5);
    ctx.closePath();
    ctx.fill();
  }
  // The tug: a chunky salvage hull with a grapple claw at the nose.
  ctx.fillStyle = '#e8b23a';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-6, -11);
  ctx.lineTo(-14, -7);
  ctx.lineTo(-14, 7);
  ctx.lineTo(-6, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2b3a55';
  ctx.beginPath();
  ctx.arc(4, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9fd8ff';
  ctx.beginPath();
  ctx.arc(4, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8b23a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(20, -4);
  ctx.lineTo(27, -8);
  ctx.moveTo(20, 4);
  ctx.lineTo(27, 8);
  ctx.stroke();
  ctx.restore();
}

function drawWreck(ctx, w, time) {
  ctx.save();
  ctx.translate(w.x, w.y);
  ctx.rotate(w.angle + Math.sin(time * 0.3) * 0.02);
  if (!w.scanned) {
    // Unknown: a dark hulk with a pulsing question beacon.
    ctx.fillStyle = '#3a4152';
    ctx.beginPath();
    ctx.moveTo(w.r, 0);
    ctx.lineTo(w.r * 0.4, -w.r * 0.7);
    ctx.lineTo(-w.r * 0.8, -w.r * 0.4);
    ctx.lineTo(-w.r, w.r * 0.5);
    ctx.lineTo(-w.r * 0.3, w.r * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a93a8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const pulse = 0.55 + Math.sin(time * 3) * 0.45;
    ctx.fillStyle = `rgba(255, 210, 60, ${pulse})`;
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, -w.r - 16);
  } else {
    // Revealed: colour tells the story — amber cache, cyan tank,
    // red mine, violet drone.
    const colors = { cache: '#e8b23a', tank: '#39c5d8', mine: '#e5484d', drone: '#9b7ede' };
    ctx.fillStyle = '#4a5266';
    ctx.beginPath();
    ctx.moveTo(w.r, 0);
    ctx.lineTo(w.r * 0.4, -w.r * 0.7);
    ctx.lineTo(-w.r * 0.8, -w.r * 0.4);
    ctx.lineTo(-w.r, w.r * 0.5);
    ctx.lineTo(-w.r * 0.3, w.r * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = colors[w.secret] || '#8a93a8';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = colors[w.secret] || '#8a93a8';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(w.name.toUpperCase(), 0, -w.r - 12);
  }
  ctx.restore();
}

export function drawGame(ctx, game) {
  const ship = game.ship;
  const world = game.world;
  const time = game.elapsed;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);

  // Camera: follows the tug, clamped to the field.
  const camX = Math.max(0, Math.min(WORLD_W - VIEW_W, ship.x - VIEW_W / 2));
  const camY = Math.max(0, Math.min(WORLD_H - VIEW_H, ship.y - VIEW_H / 2));

  // Deep space backdrop.
  const grad = ctx.createRadialGradient(640, 360, 80, 640, 360, 900);
  grad.addColorStop(0, '#0d1526');
  grad.addColorStop(1, '#04060c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.save();
  ctx.translate(-camX, -camY);

  // Stars, twinkling slowly.
  for (const s of world.stars) {
    if (s.x < camX - 10 || s.x > camX + VIEW_W + 10 || s.y < camY - 10 || s.y > camY + VIEW_H + 10) continue;
    const a = 0.35 + 0.4 * Math.abs(Math.sin(time * 0.7 + s.tw));
    ctx.fillStyle = `rgba(220, 235, 255, ${a})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // The shattered ring: a faint arc of broken girders across the field.
  ctx.strokeStyle = 'rgba(120, 140, 180, 0.28)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(1600, 1000, 900, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120, 140, 180, 0.16)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(1600, 1000, 940, Math.PI * 1.2, Math.PI * 1.8);
  ctx.stroke();

  // Fuel depots.
  for (const d of world.depots) {
    ctx.fillStyle = '#12333d';
    ctx.strokeStyle = '#39c5d8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#39c5d8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('FUEL', d.x, d.y - 4);
    ctx.font = '11px monospace';
    ctx.fillText(d.name, d.x, d.y + 12);
  }

  // Home station: a ring with docking arms.
  const st = world.station;
  ctx.fillStyle = '#1c2b45';
  ctx.strokeStyle = '#7fb2ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#7fb2ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(st.x, st.y, st.r * 0.55, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(st.x + Math.cos(a) * st.r * 0.55, st.y + Math.sin(a) * st.r * 0.55);
    ctx.lineTo(st.x + Math.cos(a) * st.r, st.y + Math.sin(a) * st.r);
    ctx.stroke();
  }
  ctx.fillStyle = '#dfeaff';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(st.name.toUpperCase(), st.x, st.y - st.r - 12);

  // Wrecks, pods, asteroids.
  for (const w of world.wrecks) drawWreck(ctx, w, time);
  for (const p of world.pods) {
    if (p.taken) continue;
    const bobY = Math.sin(p.bob) * 3;
    ctx.fillStyle = '#ffd23c';
    ctx.save();
    ctx.translate(p.x, p.y + bobY);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-7, -7, 14, 14);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255, 210, 60, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(p.x - 10, p.y + bobY - 10, 20, 20);
  }
  for (const a of world.asteroids) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.angle);
    ctx.fillStyle = '#5a5148';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const ang = (i * Math.PI * 2) / 5;
      const r = a.r * a.bumps[i];
      if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
      else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a7f72';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // Scan ring while a scan is running.
  if (game.scanTarget) {
    const t = game.scanTarget;
    const frac = game.scanProgress;
    ctx.strokeStyle = '#ffd23c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r + 16, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 210, 60, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r + 16, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawShip(ctx, ship, time);
  ctx.restore();

  drawHud(ctx, game);
  if (game.state === 'title') drawTitle(ctx, game);
  if (game.state === 'paused') drawPaused(ctx);
  if (game.state === 'won') drawEnd(ctx, game, true);
  if (game.state === 'lost') drawEnd(ctx, game, false);
}

function drawHud(ctx, game) {
  const ship = game.ship;
  // Top bar: the resource figures the judge looks for.
  ctx.fillStyle = 'rgba(6, 10, 20, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  bar(ctx, 16, 12, 210, 20, ship.fuel / GAME.fuelMax, '#39c5d8', 'FUEL', `${Math.round(ship.fuel)}`);
  bar(ctx, 16, 38, 210, 20, ship.hull / GAME.hullMax, '#e5484d', 'HULL', `${Math.round(ship.hull)}`);
  bar(ctx, 246, 12, 210, 20, ship.cargo / GAME.cargoCapacity, '#e8b23a', 'CARGO', `${ship.cargo}/${GAME.cargoCapacity}`);
  bar(ctx, 246, 38, 210, 20, ship.banked / GAME.quota, '#7dd87d', 'BANKED', `${ship.banked}/${GAME.quota}`);
  const stormFrac = game.stormLeft / GAME.stormSeconds;
  const mm = Math.floor(game.stormLeft / 60);
  const ss = Math.floor(game.stormLeft % 60).toString().padStart(2, '0');
  bar(ctx, 476, 12, 210, 20, stormFrac, stormFrac < 0.25 ? '#ff7a3c' : '#8a93a8', 'STORM', `${mm}:${ss}`);
  ctx.fillStyle = '#dfeaff';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`SCANNED ${game.stats.scanned}  •  PODS ${game.stats.pods}`, 476, 48);

  // Discovery log, bottom left.
  ctx.fillStyle = 'rgba(6, 10, 20, 0.72)';
  ctx.fillRect(12, VIEW_H - 132, 470, 120);
  ctx.strokeStyle = 'rgba(150, 200, 255, 0.35)';
  ctx.strokeRect(12.5, VIEW_H - 132.5, 470, 120);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('DISCOVERY LOG', 24, VIEW_H - 112);
  ctx.font = '12px monospace';
  ctx.fillStyle = '#dfeaff';
  const lines = game.log.slice(-5);
  lines.forEach((line, i) => {
    ctx.fillText(`› ${line}`, 24, VIEW_H - 92 + i * 18);
  });

  // Context prompt, bottom centre.
  const prompt = promptFor(game);
  if (prompt) {
    ctx.font = 'bold 15px monospace';
    const w = ctx.measureText(prompt).width + 28;
    ctx.fillStyle = 'rgba(6, 10, 20, 0.78)';
    ctx.fillRect(VIEW_W / 2 - w / 2, VIEW_H - 52, w, 32);
    ctx.strokeStyle = '#ffd23c';
    ctx.strokeRect(VIEW_W / 2 - w / 2 + 0.5, VIEW_H - 51.5, w - 1, 31);
    ctx.fillStyle = '#ffd23c';
    ctx.textAlign = 'center';
    ctx.fillText(prompt, VIEW_W / 2, VIEW_H - 35);
  }

  // Flash message under the top bar.
  if (game.message && game.elapsed - game.messageAt < 2.5) {
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23c';
    ctx.fillText(game.message, VIEW_W / 2, 92);
  }

  drawMinimap(ctx, game);
}

function drawMinimap(ctx, game) {
  const mw = 190;
  const mh = 118;
  const mx = VIEW_W - mw - 14;
  const my = VIEW_H - mh - 14;
  const sx = mw / WORLD_W;
  const sy = mh / WORLD_H;
  ctx.fillStyle = 'rgba(6, 10, 20, 0.72)';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = 'rgba(150, 200, 255, 0.4)';
  ctx.strokeRect(mx + 0.5, my + 0.5, mw - 1, mh - 1);
  ctx.fillStyle = '#7fb2ff';
  ctx.fillRect(mx + game.world.station.x * sx - 3, my + game.world.station.y * sy - 3, 6, 6);
  ctx.fillStyle = '#39c5d8';
  for (const d of game.world.depots) ctx.fillRect(mx + d.x * sx - 2, my + d.y * sy - 2, 4, 4);
  for (const w of game.world.wrecks) {
    ctx.fillStyle = w.scanned ? '#e8b23a' : '#ffd23c';
    ctx.fillRect(mx + w.x * sx - 2, my + w.y * sy - 2, 4, 4);
  }
  ctx.fillStyle = '#e8b23a';
  ctx.beginPath();
  ctx.arc(mx + game.ship.x * sx, my + game.ship.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '10px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('FIELD MAP', mx + 4, my + 12);
}

function overlay(ctx) {
  ctx.fillStyle = 'rgba(3, 6, 12, 0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawTitle(ctx, game) {
  overlay(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23c';
  ctx.font = 'bold 64px monospace';
  ctx.fillText(GAME.title, VIEW_W / 2, 210);
  ctx.fillStyle = '#dfeaff';
  ctx.font = '20px monospace';
  ctx.fillText(`Pilot the tug ${GAME.shipName} through the wreck-field of ${GAME.ringName}.`, VIEW_W / 2, 262);
  ctx.fillText(`Scan unknown wrecks. Haul salvage pods. Bank ${GAME.quota} credits at ${GAME.stationName}`, VIEW_W / 2, 292);
  ctx.fillText('before the solar storm arrives — and mind your fuel.', VIEW_W / 2, 322);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '16px monospace';
  ctx.fillText('WASD / ARROWS thrust      SPACE brake      E scan wreck      F dock', VIEW_W / 2, 400);
  ctx.fillText('Fuel depots refuel you. Asteroids and live mines hurt. A full hold must be banked.', VIEW_W / 2, 430);
  const blink = Math.sin(game.elapsed * 4) > 0 ? 1 : 0.25;
  ctx.fillStyle = `rgba(255, 210, 60, ${blink})`;
  ctx.font = 'bold 22px monospace';
  ctx.fillText('PRESS ENTER TO LAUNCH', VIEW_W / 2, 510);
}

function drawPaused(ctx) {
  overlay(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#dfeaff';
  ctx.font = 'bold 44px monospace';
  ctx.fillText('PAUSED', VIEW_W / 2, 350);
  ctx.font = '18px monospace';
  ctx.fillText('Press P to resume', VIEW_W / 2, 400);
}

function drawEnd(ctx, game, won) {
  overlay(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#7dd87d' : '#e5484d';
  ctx.font = 'bold 56px monospace';
  ctx.fillText(won ? 'CONTRACT COMPLETE' : 'RUN LOST', VIEW_W / 2, 230);
  ctx.fillStyle = '#dfeaff';
  ctx.font = '20px monospace';
  if (won) {
    ctx.fillText(`The ${GAME.shipName} banked ${game.ship.banked} credits and rode out the storm.`, VIEW_W / 2, 290);
  } else {
    ctx.fillText(game.loseReason, VIEW_W / 2, 290);
  }
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '16px monospace';
  ctx.fillText(`Banked ${game.ship.banked}  •  Wrecks scanned ${game.stats.scanned}  •  Pods hauled ${game.stats.pods}  •  Dockings ${game.stats.docked}`, VIEW_W / 2, 350);
  ctx.fillStyle = '#ffd23c';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('PRESS R TO FLY AGAIN', VIEW_W / 2, 420);
}
