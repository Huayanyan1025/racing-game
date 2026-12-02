// Race state: countdown, laps, checkpoints, timing, positions and the
// settlement. A lap only counts when every gate round the loop was passed
// in order, so cutting a corner cannot fake a lap.
import { COUNTDOWN_MS, GATE_RADIUS, SCORE_BASE, SCORE_PER_PLACE, SCORE_PER_SECOND, SCORE_PAR_SECONDS, TOTAL_LAPS } from './config.js';
import { GATES, pointAt, TRACK_LENGTH, TRACK_PERIMETER } from './track.js';
import { makePlayerCar, makeRivalCar, stepPlayerCar, stepRivalCar } from './car.js';
import { makeRng } from './random.js';

const RIVAL_DEFS = [
  { pace: 0.97, lane: -26, color: '#2563eb', name: 'AZURE' },
  { pace: 0.93, lane: 24, color: '#f59e0b', name: 'AMBER' },
  { pace: 0.89, lane: 0, color: '#16a34a', name: 'JADE' },
];

export function makeRace(seed) {
  const rng = makeRng(seed);
  const race = {
    phase: 'title', // title | countdown | racing | finished
    countdownLeft: COUNTDOWN_MS,
    time: 0,
    lap: 1,
    lapStart: 0,
    lapTimes: [],
    bestLap: null,
    nextGate: 1,
    gatesPassed: 0,
    player: makePlayerCar(GATES[0]),
    rivals: RIVAL_DEFS.map((d, i) =>
      makeRivalCar(i, d.pace * (0.97 + rng() * 0.06), d.lane, d.color, d.name),
    ),
    finishOrder: [],
    score: 0,
    message: '',
    messageTimer: 0,
    offTrackTime: 0,
  };
  // Line the cars up just behind the start line, player at the back.
  race.player.centreIndex = (GATES[0] - 22 + TRACK_LENGTH) % TRACK_LENGTH;
  const [sx, sy] = pointAt(race.player.centreIndex);
  race.player.x = sx;
  race.player.y = sy;
  return race;
}

export function startCountdown(race) {
  race.phase = 'countdown';
  race.countdownLeft = COUNTDOWN_MS;
}

function gateReached(race, gateIndex) {
  const [gx, gy] = pointAt(GATES[gateIndex]);
  const dx = race.player.x - gx;
  const dy = race.player.y - gy;
  return dx * dx + dy * dy < GATE_RADIUS * GATE_RADIUS;
}

function positionOf(race) {
  const entries = [
    { name: 'YOU', progress: race.player.distance },
    ...race.rivals.map((r) => ({ name: r.name, progress: r.distance })),
  ];
  entries.sort((a, b) => b.progress - a.progress);
  return entries.findIndex((e) => e.name === 'YOU') + 1;
}

export function playerProgress(race) {
  return race.player.distance;
}

function finishRace(race) {
  race.phase = 'finished';
  const raceDistance = TOTAL_LAPS * TRACK_PERIMETER;
  const order = [
    { name: 'YOU', time: race.time },
    ...race.rivals.map((r) => ({
      name: r.name,
      // A rival still on track finishes after the time its remaining
      // distance takes at its current speed.
      time: race.time + Math.max(0, raceDistance - r.distance) / Math.max(60, r.speed),
    })),
  ];
  order.sort((a, b) => a.time - b.time);
  race.finishOrder = order;
  const place = order.findIndex((e) => e.name === 'YOU') + 1;
  const seconds = race.time;
  race.score = Math.max(
    50,
    Math.round(
      SCORE_BASE -
        Math.max(0, seconds - SCORE_PAR_SECONDS) * SCORE_PER_SECOND -
        (place - 1) * SCORE_PER_PLACE,
    ),
  );
  race.place = place;
}

export function stepRace(race, input, dt) {
  if (race.phase === 'countdown') {
    race.countdownLeft -= dt * 1000;
    if (race.countdownLeft <= 0) {
      race.phase = 'racing';
      race.time = 0;
      race.lapStart = 0;
    }
    return;
  }
  if (race.phase !== 'racing') return;

  race.time += dt;
  stepPlayerCar(race.player, input, dt);
  for (const rival of race.rivals) stepRivalCar(rival, dt);

  if (race.player.offTrack) {
    race.offTrackTime += dt;
    if (race.messageTimer <= 0) {
      race.message = 'OFF TRACK — SLOW!';
      race.messageTimer = 1.2;
    }
  }
  if (race.messageTimer > 0) race.messageTimer -= dt;

  // Gates in order. Passing the start gate after all three others is a lap.
  if (gateReached(race, race.nextGate)) {
    race.gatesPassed += 1;
    if (race.nextGate === 0) {
      const lapTime = race.time - race.lapStart;
      race.lapTimes.push(lapTime);
      if (race.bestLap === null || lapTime < race.bestLap) race.bestLap = lapTime;
      race.lap += 1;
      race.lapStart = race.time;
      if (race.lap > TOTAL_LAPS) {
        finishRace(race);
        return;
      }
      race.message = `LAP ${race.lap} / ${TOTAL_LAPS}`;
      race.messageTimer = 1.6;
    }
    race.nextGate = (race.nextGate + 1) % GATES.length;
  }

  race.position = positionOf(race);
}

export function formatTime(seconds) {
  if (seconds === null || seconds === undefined || !isFinite(seconds)) return '--:--.---';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

export function speedKmh(car) {
  return Math.round(Math.abs(car.speed) * 0.55);
}
