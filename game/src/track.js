// The circuit: a closed Catmull-Rom spline through control points, sampled
// into a dense centreline. Everything about laps, off-track and AI driving
// is measured against this centreline.
import { TRACK_HALF_WIDTH } from './config.js';

// Control points of the circuit, clockwise, on a 1280x720 view.
export const CONTROL_POINTS = [
  [170, 200],
  [400, 110],
  [700, 105],
  [1010, 140],
  [1140, 300],
  [1080, 480],
  [860, 600],
  [560, 615],
  [330, 560],
  [150, 420],
];

const SAMPLES_PER_SPAN = 48;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  const x =
    0.5 *
    (2 * p1[0] +
      (-p0[0] + p2[0]) * t +
      (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
      (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
  const y =
    0.5 *
    (2 * p1[1] +
      (-p0[1] + p2[1]) * t +
      (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
      (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
  return [x, y];
}

function sampleCentreline() {
  const pts = [];
  const n = CONTROL_POINTS.length;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL_POINTS[(i - 1 + n) % n];
    const p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % n];
    const p3 = CONTROL_POINTS[(i + 2) % n];
    for (let s = 0; s < SAMPLES_PER_SPAN; s++) {
      pts.push(catmullRom(p0, p1, p2, p3, s / SAMPLES_PER_SPAN));
    }
  }
  return pts;
}

export const CENTRELINE = sampleCentreline();
export const TRACK_LENGTH = CENTRELINE.length;

// Length of one lap in pixels, and the average spacing between samples.
export const TRACK_PERIMETER = CENTRELINE.reduce((sum, p, i) => {
  const q = CENTRELINE[(i + 1) % CENTRELINE.length];
  return sum + Math.hypot(q[0] - p[0], q[1] - p[1]);
}, 0);
export const SAMPLE_SPACING = TRACK_PERIMETER / TRACK_LENGTH;

// Gates at quarter points round the loop; gate 0 is the start/finish line.
export const GATES = [0, 0.25, 0.5, 0.75].map((f) => Math.floor(f * TRACK_LENGTH));

export function pointAt(index) {
  const i = ((Math.round(index) % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH;
  return CENTRELINE[i];
}

export function tangentAt(index) {
  const a = pointAt(index);
  const b = pointAt(index + 2);
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  return [dx / len, dy / len];
}

export function normalAt(index) {
  const [tx, ty] = tangentAt(index);
  return [-ty, tx];
}

// Curvature ahead: how sharply the track bends between two sample indices.
// 0 is straight, 1 is a hairpin. Used to set corner speeds.
export function bendBetween(from, to) {
  const a = tangentAt(from);
  const b = tangentAt(to);
  const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]));
  return 1 - dot;
}

// Unwrapped progress along the centreline, in pixels: how far the car has
// travelled forward round the loop, so rivals and the player compare fairly.
export function advanceDistance(prevIndex, nextIndex) {
  let delta = nextIndex - prevIndex;
  while (delta > TRACK_LENGTH / 2) delta -= TRACK_LENGTH;
  while (delta < -TRACK_LENGTH / 2) delta += TRACK_LENGTH;
  return delta * SAMPLE_SPACING;
}
// the result stays continuous lap after lap instead of jumping across the loop.
export function nearestIndex(x, y, hint) {
  const window = 26;
  let best = hint;
  let bestDist = Infinity;
  for (let d = -window; d <= window; d++) {
    const i = ((hint + d) % TRACK_LENGTH + TRACK_LENGTH) % TRACK_LENGTH;
    const p = CENTRELINE[i];
    const dist = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y);
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
    }
  }
  return { index: best, dist: Math.sqrt(bestDist) };
}

export function isOffTrack(lateralDist) {
  return lateralDist > TRACK_HALF_WIDTH;
}

export function isBeyondWall(lateralDist) {
  return lateralDist > TRACK_HALF_WIDTH + 30;
}
