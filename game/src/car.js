// Car physics for the player, and the racing line driver for the rivals.
// The player car is a point with a heading and a speed; steering bites
// harder the faster the car goes, and grass is slow.
import {
  ACCEL,
  BRAKE,
  CAR_LENGTH,
  CAR_WIDTH,
  DRAG,
  OFFTRACK_DRAG,
  OFFTRACK_TOP_SPEED,
  REVERSE_MAX,
  TOP_SPEED,
  TRACK_HALF_WIDTH,
  TURN_RATE,
} from './config.js';
import { bendBetween, advanceDistance, isBeyondWall, isOffTrack, nearestIndex, normalAt, pointAt, tangentAt, TRACK_LENGTH } from './track.js';

export function makePlayerCar(startIndex) {
  const [x, y] = pointAt(startIndex);
  const [tx, ty] = tangentAt(startIndex);
  return {
    x,
    y,
    angle: Math.atan2(ty, tx),
    speed: 0,
    centreIndex: startIndex,
    lateral: 0,
    distance: 0,
    offTrack: false,
    scraping: false,
    width: CAR_WIDTH,
    length: CAR_LENGTH,
    color: '#e63b2e',
    trim: '#ffd23f',
    name: 'YOU',
  };
}

// One physics step for the player. input: { up, down, left, right }.
export function stepPlayerCar(car, input, dt) {
  const wasOffTrack = car.offTrack;
  if (input.up) car.speed += ACCEL * dt;
  if (input.down) {
    if (car.speed > 5) car.speed -= BRAKE * dt;
    else car.speed -= ACCEL * 0.5 * dt;
  }
  if (!input.up && !input.down) {
    // Coast: gentle rolling drag.
    car.speed -= car.speed * DRAG * 0.4 * dt;
  }
  if (car.speed > 0) car.speed -= car.speed * DRAG * dt;
  if (car.speed < 0) car.speed += -car.speed * DRAG * dt;

  const top = car.offTrack ? OFFTRACK_TOP_SPEED : TOP_SPEED;
  if (car.speed > top) car.speed = top;
  if (car.speed < -REVERSE_MAX) car.speed = -REVERSE_MAX;
  if (Math.abs(car.speed) < 2 && !input.up && !input.down) car.speed = 0;

  // Steering: no turn at a standstill, full turn once rolling.
  const steerAuthority = Math.min(1, Math.abs(car.speed) / 120);
  const dir = car.speed >= 0 ? 1 : -1;
  if (input.left) car.angle -= TURN_RATE * steerAuthority * dir * dt;
  if (input.right) car.angle += TURN_RATE * steerAuthority * dir * dt;

  car.x += Math.cos(car.angle) * car.speed * dt;
  car.y += Math.sin(car.angle) * car.speed * dt;

  const near = nearestIndex(car.x, car.y, car.centreIndex);
  car.distance += advanceDistance(car.centreIndex, near.index);
  car.centreIndex = near.index;
  car.lateral = near.dist;
  car.offTrack = isOffTrack(near.dist);
  if (car.offTrack) car.speed -= car.speed * OFFTRACK_DRAG * dt;

  // The wall: the outer edge of the runoff. Push the car back and scrub speed.
  car.scraping = false;
  if (isBeyondWall(near.dist)) {
    const [nx, ny] = normalAt(near.index);
    const p = pointAt(near.index);
    const vx = car.x - p[0];
    const vy = car.y - p[1];
    const side = vx * nx + vy * ny >= 0 ? 1 : -1;
    const limit = TRACK_HALF_WIDTH + 28;
    car.x = p[0] + nx * side * limit;
    car.y = p[1] + ny * side * limit;
    car.speed *= 0.55;
    car.scraping = true;
  }
  return wasOffTrack !== car.offTrack;
}

// A rival car: it chases a point ahead of it on the centreline, slowing for
// bends, with its own pace and a fixed lane offset so the field spreads out.
export function makeRivalCar(slot, pace, laneOffset, color, name) {
  const startIndex = Math.floor(TRACK_LENGTH * (0.97 - slot * 0.02));
  const [x, y] = pointAt(startIndex);
  const [tx, ty] = tangentAt(startIndex);
  return {
    x,
    y,
    angle: Math.atan2(ty, tx),
    speed: 0,
    centreIndex: startIndex,
    lateral: 0,
    distance: 0,
    offTrack: false,
    scraping: false,
    width: CAR_WIDTH,
    length: CAR_LENGTH,
    color,
    trim: '#ffffff',
    name,
    pace,
    laneOffset,
  };
}

export function stepRivalCar(car, dt) {
  // Target speed from the bend ahead: tight corners mean slow down.
  const bend = bendBetween(car.centreIndex, car.centreIndex + 26);
  const cornerTop = TOP_SPEED * (1 - bend * 0.62);
  const target = Math.min(TOP_SPEED * car.pace, cornerTop);
  if (car.speed < target) car.speed += ACCEL * 0.9 * dt;
  else car.speed -= BRAKE * 0.8 * dt;
  if (car.speed < 0) car.speed = 0;

  const lookAhead = car.centreIndex + 14;
  const [tx, ty] = tangentAt(lookAhead);
  const [nx, ny] = normalAt(lookAhead);
  const aimX = pointAt(lookAhead)[0] + nx * car.laneOffset;
  const aimY = pointAt(lookAhead)[1] + ny * car.laneOffset;
  const want = Math.atan2(aimY - car.y, aimX - car.x);
  let diff = want - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  car.angle += Math.max(-TURN_RATE * dt, Math.min(TURN_RATE * dt, diff));
  car.x += Math.cos(car.angle) * car.speed * dt;
  car.y += Math.sin(car.angle) * car.speed * dt;

  const near = nearestIndex(car.x, car.y, car.centreIndex);
  car.distance += advanceDistance(car.centreIndex, near.index);
  car.centreIndex = near.index;
  car.lateral = near.dist;
}
