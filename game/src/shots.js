// The screenshot scenes behind ?shot=start|race|drift|finish. Each one plays
// the real rules forward from a fresh race for a fixed number of steps,
// steered by an autopilot that drives the racing line and brakes for bends,
// so the frame is what a real race looks like and the same seed always gives
// the same frame. The finish pilot races to the line, so the results screen
// is a real result.
import { RACE } from './config.js';
import { stepCar } from './car.js';
import { rivalDrive } from './rivals.js';
import { bendAhead, linePoint } from './track.js';
import { SCREEN_FINISH, SCREEN_RACE } from './race.js';

const SAMPLE = 1 / 60;

/** An autopilot drive input for a car following the racing line. */
function autopilot(car, player, reckless, slide = false) {
  const hint = car.hint >= 0 ? car.hint : 0;
  const target = linePoint(hint, 26, car.lateral);
  const dx = target.x - car.x;
  const dy = target.y - car.y;
  const want = Math.atan2(dy, dx);
  let diff = want - car.angle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const steer = Math.max(-1, Math.min(1, diff * 2.4));
  const bend = Math.abs(bendAhead(hint, 60));
  const cornerSpeed = 660 * (1 - Math.min(0.62, bend * (reckless ? 1.15 : 0.9)));
  let targetSpeed = Math.min(660 * car.skill, cornerSpeed);
  // Showboating for the drift shot: carry speed into the sharp bends and
  // kick the tail out with the handbrake instead of braking for them.
  const slideNow = slide && bend > 0.25 && car.speed > 200;
  if (slideNow) targetSpeed = Math.max(targetSpeed, 420);
  const drive = { throttle: 0, brake: 0, steer, handbrake: false };
  if (car.speed < targetSpeed) drive.throttle = 1;
  else if (car.speed > targetSpeed + 30) drive.brake = 1;
  if (slideNow) drive.handbrake = true;
  return drive;
}

/** Run the race forward `seconds` with the autopilot driving the player. */
function simulate(race, seconds, reckless = false, slide = false) {
  const steps = Math.round(seconds / SAMPLE);
  let time = race.time;
  for (let i = 0; i < steps; i++) {
    time += SAMPLE;
    stepCar(race.player, autopilot(race.player, race.player, reckless, slide), SAMPLE, time);
    if (race.player.lap > RACE.laps && !race.player.finished) {
      race.player.finished = true;
      race.player.finishTime = time;
    }
    for (const car of race.cars) {
      if (car === race.player) continue;
      stepCar(car, rivalDrive(car, race.player, SAMPLE), SAMPLE, time);
      if (car.lap > RACE.laps && !car.finished) {
        car.finished = true;
        car.finishTime = time;
      }
    }
    // Skid marks while the player drifts, as the live race records them.
    const p = race.player;
    if (p.drifting) {
      const back = { x: p.x - Math.cos(p.angle) * 16, y: p.y - Math.sin(p.angle) * 16 };
      const side = { x: -Math.sin(p.angle), y: Math.cos(p.angle) };
      for (const s of [-9, 9]) {
        race.skids.push({
          x1: back.x + side.x * s,
          y1: back.y + side.y * s,
          x2: back.x + side.x * s - p.vx * SAMPLE,
          y2: back.y + side.y * s - p.vy * SAMPLE,
          life: 1,
        });
      }
    }
  }
  race.time = time;
}

/**
 * Stage one scene. Returns a fixed camera for it (or null to follow the
 * player) and leaves the race on the screen the screenshot shows.
 */
export function stageShot(race, shot) {
  // The countdown is skipped: every scene starts from GO with the clock
  // running, exactly as a race in progress looks.
  race.screen = SCREEN_RACE;
  race.time = 0;
  for (const car of race.cars) {
    car.lapStart = 0;
    car._s = null;
  }
  if (shot === 'start') {
    // The grid at GO, seen wide: the whole circuit reads in one frame, the
    // four cars bunched on the start straight, the first corner ahead.
    simulate(race, 1.2);
    const zoom = 1280 / 3040;
    return { x: -120, y: 280, w: 1280 / zoom, h: 720 / zoom, zoom };
  }
  if (shot === 'race') {
    // Mid-race, lap 2, the player dicing through the S-curves.
    simulate(race, 34);
    return null;
  }
  if (shot === 'drift') {
    // The twisty middle of the race, taken hard: get there first, then step
    // forward in small chunks and freeze the moment the player is sliding.
    // Hold the slide while it lasts so the skid trail lengthens and the
    // player pulls clear of the pack before the frame freezes.
    simulate(race, 20, true);
    let guard = 0;
    while (!race.player.drifting && guard++ < 200) simulate(race, 0.25, true, true);
    guard = 0;
    while (race.player.drifting && guard++ < 8) simulate(race, 0.25, true, true);
    return null;
  }
  if (shot === 'finish') {
    // Race the whole distance in small chunks, then freeze on the results
    // screen. The finish times are the exact crossing times simulate records.
    let guard = 0;
    while (!race.player.finished && guard++ < 1200) simulate(race, 0.25);
    if (race.player.finished) race.finish(null);
    race.screen = SCREEN_FINISH;
    return null;
  }
  return null;
}
