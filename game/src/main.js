// Apex Circuit: the game loop. A race is 3 laps round one circuit against
// three rivals; the first across the line after lap 3 wins the settlement.
import { VIEW_H, VIEW_W } from './config.js';
import { makeRace, startCountdown, stepRace } from './world.js';
import { render } from './render.js';
import { bindInput, makeInput } from './input.js';
import { stageShot } from './shots.js';
import { makeRng } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1);
const shot = params.get('shot');

// Deterministic grass speckles, fixed by the seed.
const dotRng = makeRng(seed * 7919 + 13);
const seedDots = [];
for (let i = 0; i < 240; i++) {
  seedDots.push([dotRng() * VIEW_W, dotRng() * VIEW_H, 1 + dotRng() * 2.5]);
}

let race = makeRace(seed);
const input = makeInput();
let paused = false;

function resize() {
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
}
resize();

function restart() {
  race = makeRace(seed);
  paused = false;
}

bindInput(input, canvas, () => {
  if (race.phase === 'title') startCountdown(race);
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (input.restart) {
    input.restart = false;
    restart();
  }
  if (input.pause) {
    input.pause = false;
    paused = !paused;
  }
  if (!paused) stepRace(race, input, dt);
  render(ctx, race, seedDots);
  requestAnimationFrame(frame);
}

if (shot) {
  stageShot(race, shot);
  render(ctx, race, seedDots);
} else {
  requestAnimationFrame(frame);
}
