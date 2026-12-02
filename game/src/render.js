// Canvas drawing: grass, asphalt, kerbs, the cars, the HUD, the minimap
// and every screen. Nothing here loads from the network.
import { VIEW_H, VIEW_W, TOTAL_LAPS, TRACK_HALF_WIDTH } from './config.js';
import { CENTRELINE, GATES, pointAt, tangentAt, TRACK_LENGTH, bendBetween } from './track.js';
import { formatTime, speedKmh } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function strokeCentreline(ctx, width, style) {
  ctx.beginPath();
  for (let i = 0; i <= TRACK_LENGTH; i++) {
    const p = CENTRELINE[i % TRACK_LENGTH];
    if (i === 0) ctx.moveTo(p[0], p[1]);
    else ctx.lineTo(p[0], p[1]);
  }
  ctx.closePath();
  ctx.lineWidth = width;
  ctx.strokeStyle = style;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function drawGrass(ctx, seedDots) {
  ctx.fillStyle = '#3d8b37';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Mown stripes across the grass, for depth.
  ctx.fillStyle = '#35802f';
  for (let i = 0; i < 9; i++) {
    if (i % 2 === 0) ctx.fillRect(0, i * 80, VIEW_W, 80);
  }
  // Deterministic speckles.
  ctx.fillStyle = '#2f7a2b';
  for (const [x, y, r] of seedDots) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Gravel runoff ring outside the asphalt.
  strokeCentreline(ctx, TRACK_HALF_WIDTH * 2 + 22, '#c9b18a');
}

function drawKerbs(ctx) {
  // Red and white blocks on the outside edge where the track bends.
  for (let i = 0; i < TRACK_LENGTH; i += 8) {
    const bend = bendBetween(i, i + 18);
    if (bend < 0.08) continue;
    const [x, y] = pointAt(i);
    const [tx, ty] = tangentAt(i);
    const nx = -ty;
    const ny = tx;
    const side = bendBetween(i + 4, i + 22) >= 0 ? 1 : 1;
    const kx = x + nx * side * (TRACK_HALF_WIDTH + 6);
    const ky = y + ny * side * (TRACK_HALF_WIDTH + 6);
    ctx.fillStyle = Math.floor(i / 8) % 2 === 0 ? '#e63b2e' : '#f5f5f5';
    ctx.save();
    ctx.translate(kx, ky);
    ctx.rotate(Math.atan2(ty, tx));
    ctx.fillRect(-7, -7, 14, 14);
    ctx.restore();
  }
}

function drawStartLine(ctx) {
  const [x, y] = pointAt(GATES[0]);
  const [tx, ty] = tangentAt(GATES[0]);
  const nx = -ty;
  const ny = tx;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(ty, tx));
  for (let row = -1; row <= 1; row++) {
    for (let col = 0; col < 8; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#111111' : '#ffffff';
      ctx.fillRect(-9 + row * 6, -TRACK_HALF_WIDTH + col * (TRACK_HALF_WIDTH * 2 / 8), 6, TRACK_HALF_WIDTH * 2 / 8);
    }
  }
  ctx.restore();
}

function drawCar(ctx, car) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  // Wheels.
  ctx.fillStyle = '#141414';
  const w = car.width;
  const l = car.length;
  ctx.fillRect(-l / 2 + 2, -w / 2 - 3, 9, 5);
  ctx.fillRect(-l / 2 + 2, w / 2 - 2, 9, 5);
  ctx.fillRect(l / 2 - 11, -w / 2 - 3, 9, 5);
  ctx.fillRect(l / 2 - 11, w / 2 - 2, 9, 5);
  // Body.
  ctx.fillStyle = car.color;
  roundRect(ctx, -l / 2, -w / 2, l, w, 6);
  ctx.fill();
  // Nose stripe.
  ctx.fillStyle = car.trim;
  ctx.fillRect(l / 2 - 7, -w / 2 + 3, 4, w - 6);
  // Windshield and roof.
  ctx.fillStyle = '#1b2a4a';
  roundRect(ctx, l / 2 - 16, -w / 2 + 3, 8, w - 6, 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  roundRect(ctx, -6, -w / 2 + 3, 10, w - 6, 2);
  ctx.fill();
  // Rear wing.
  ctx.fillStyle = car.trim;
  ctx.fillRect(-l / 2 - 2, -w / 2 - 1, 4, w + 2);
  ctx.restore();
  // Name tag above the car.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(car.name, car.x, car.y - car.length / 2 - 8);
}

function drawMinimap(ctx, race) {
  const scale = 0.11;
  const ox = VIEW_W - 206;
  const oy = 96;
  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = 'rgba(10, 14, 20, 0.72)';
  roundRect(ctx, ox - 8, oy - 8, 184, 96, 10);
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i <= TRACK_LENGTH; i += 4) {
    const p = CENTRELINE[i % TRACK_LENGTH];
    if (i === 0) ctx.moveTo(ox + p[0] * scale, oy + p[1] * scale);
    else ctx.lineTo(ox + p[0] * scale, oy + p[1] * scale);
  }
  ctx.closePath();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#5b6470';
  ctx.stroke();
  const dot = (car, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox + car.x * scale, oy + car.y * scale, 4, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const rival of race.rivals) dot(rival, rival.color);
  dot(race.player, '#ffd23f');
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10, 14, 20, 0.78)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawHud(ctx, race) {
  const speed = speedKmh(race.player);
  // Lap.
  panel(ctx, 16, 14, 190, 64);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LAP', 30, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`${Math.min(race.lap, TOTAL_LAPS)} / ${TOTAL_LAPS}`, 30, 66);
  // Speed, centre.
  panel(ctx, VIEW_W / 2 - 110, 14, 220, 64);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SPEED', VIEW_W / 2, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`${speed}`, VIEW_W / 2 - 18, 66);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#c8ccd4';
  ctx.fillText('km/h', VIEW_W / 2 + 42, 66);
  // Time and best lap.
  panel(ctx, VIEW_W - 300, 14, 284, 64);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TIME', VIEW_W - 286, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(formatTime(race.time), VIEW_W - 286, 64);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('BEST', VIEW_W - 148, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(formatTime(race.bestLap), VIEW_W - 148, 64);
  // Position badge.
  const pos = race.position || 4;
  panel(ctx, 16, 88, 110, 52);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('POSITION', 28, 106);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`${pos} / 4`, 28, 132);
  drawMinimap(ctx, race);
  // Off-track warning.
  if (race.messageTimer > 0 && race.message) {
    ctx.fillStyle = '#ff5a4e';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(race.message, VIEW_W / 2, 150);
  }
  // Speed streaks at full tilt.
  if (Math.abs(race.player.speed) > 200) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const y = 120 + i * 90;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(46, y);
      ctx.moveTo(VIEW_W, y + 40);
      ctx.lineTo(VIEW_W - 46, y + 40);
      ctx.stroke();
    }
  }
}

function drawTitle(ctx, race) {
  ctx.fillStyle = 'rgba(8, 10, 16, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('APEX CIRCUIT', VIEW_W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('3 LAPS  •  4 DRIVERS  •  ONE WINNER', VIEW_W / 2, 300);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#d6dae0';
  ctx.fillText('Up / W accelerate  •  Down / S brake  •  Left / Right steer  •  R restart', VIEW_W / 2, 360);
  ctx.fillText('Stay on the asphalt — grass is slow. Pass every gate to count a lap.', VIEW_W / 2, 392);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO RACE', VIEW_W / 2, 470);
}

function drawCountdown(ctx, race) {
  const n = Math.ceil(race.countdownLeft / 1000);
  ctx.fillStyle = 'rgba(8, 10, 16, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 150px sans-serif';
  ctx.fillText(String(Math.max(1, n)), VIEW_W / 2, 380);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('GET READY', VIEW_W / 2, 450);
}

function drawFinished(ctx, race) {
  ctx.fillStyle = 'rgba(8, 10, 16, 0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 300, 130, 600, 440);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText(race.place === 1 ? 'YOU WIN!' : 'RACE OVER', VIEW_W / 2, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`POSITION  ${race.place} / 4`, VIEW_W / 2, 268);
  ctx.font = '22px sans-serif';
  ctx.fillStyle = '#d6dae0';
  ctx.fillText(`FINAL TIME   ${formatTime(race.time)}`, VIEW_W / 2, 318);
  ctx.fillText(`BEST LAP   ${formatTime(race.bestLap)}`, VIEW_W / 2, 352);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(`SCORE  ${race.score}`, VIEW_W / 2, 424);
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px sans-serif';
  const order = race.finishOrder.map((e) => `${e.name} ${formatTime(e.time)}`).join('   •   ');
  ctx.fillText(order, VIEW_W / 2, 472);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('PRESS R TO RACE AGAIN', VIEW_W / 2, 528);
}

export function render(ctx, race, seedDots) {
  drawGrass(ctx, seedDots);
  strokeCentreline(ctx, TRACK_HALF_WIDTH * 2 + 6, '#f5f5f5');
  strokeCentreline(ctx, TRACK_HALF_WIDTH * 2, '#3a3f47');
  // Centre dashes.
  ctx.setLineDash([18, 22]);
  strokeCentreline(ctx, 3, '#e8c93a');
  ctx.setLineDash([]);
  drawKerbs(ctx);
  drawStartLine(ctx);
  for (const rival of race.rivals) drawCar(ctx, rival);
  drawCar(ctx, race.player);
  if (race.phase === 'racing' || race.phase === 'countdown') drawHud(ctx, race);
  if (race.phase === 'title') drawTitle(ctx, race);
  if (race.phase === 'countdown') drawCountdown(ctx, race);
  if (race.phase === 'finished') drawFinished(ctx, race);
}
