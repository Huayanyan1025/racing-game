// Screenshot staging: drive the car with a real-rules autopilot so every
// screenshot is a genuine render of play, then flag window.__shotReady.
//   ?shot=start&seed=1  title screen over the track
//   ?shot=play&seed=1   mid-race, lap 1, after ~9 seconds of driving
//   ?shot=race&seed=1   lap 2, deep in the field
//   ?shot=end&seed=1    the settlement screen after a full 3-lap race
import { startCountdown, stepRace } from './world.js';
import { bendBetween, pointAt } from './track.js';

function autopilotInput(race) {
  const car = race.player;
  const look = car.centreIndex + 22;
  const bend = bendBetween(car.centreIndex, look);
  const input = { up: true, down: false, left: false, right: false };
  // Brake for sharp corners.
  if (bend > 0.22 && Math.abs(car.speed) > 150) input.down = true;
  // Steer toward a point ahead on the centreline.
  const aim = look + 10;
  const [aimX, aimY] = pointAt(aim);
  const dx = aimX - car.x;
  const dy = aimY - car.y;
  const want = Math.atan2(dy, dx);
  let diff = want - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (diff > 0.12) input.right = true;
  else if (diff < -0.12) input.left = true;
  return input;
}

function runAutopilot(race, seconds) {
  const dt = 1 / 60;
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) {
    if (race.phase === 'countdown') {
      race.countdownLeft = 0;
      race.phase = 'racing';
      race.time = 0;
      race.lapStart = 0;
      continue;
    }
    if (race.phase !== 'racing') break;
    stepRace(race, autopilotInput(race), dt);
  }
}

export function stageShot(race, shot) {
  window.__shotReady = false;
  if (shot === 'start') {
    window.__shotReady = true;
    return;
  }
  startCountdown(race);
  if (shot === 'play') {
    runAutopilot(race, 9);
  } else if (shot === 'race') {
    runAutopilot(race, 26);
  } else if (shot === 'end') {
    // Drive the whole race forward under the real rules until it settles.
    runAutopilot(race, 220);
    if (race.phase !== 'finished') {
      // A slow autopilot lap can run long; keep driving in chunks.
      runAutopilot(race, 120);
    }
  }
  window.__shotReady = true;
}
