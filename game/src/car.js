// One racing car: position, heading and speed, stepped with simple arcade
// physics — grip pulls velocity toward the heading, so a handbrake turn
// slides, and sand drags the car down while the kerbs do not.
import { CAR, TRACK } from './config.js';
import { nearest, track } from './track.js';

export function makeCar(spec, slot) {
  return {
    name: spec.name,
    color: spec.color,
    dark: spec.dark,
    number: spec.number ?? 0,
    skill: spec.skill ?? 1,
    lateral: spec.lateral ?? 0,
    x: slot.x,
    y: slot.y,
    angle: slot.angle,
    speed: 0,
    vx: 0,
    vy: 0,
    offTrack: false,
    drifting: false,
    scraping: false,
    hint: -1,
    lap: 1,
    progress: 0, // total distance raced: (lap - 1) * length + s
    finished: false,
    finishTime: 0,
    lapTimes: [],
    lapStart: 0,
    bestLap: 0,
    _s: null, // last distance-along-track, for lap counting
  };
}

/**
 * Step a car for dt seconds. `drive` is { throttle, brake, steer, handbrake }.
 * Returns nothing; the car is updated in place and its lap progress refreshed.
 */
export function stepCar(car, drive, dt, raceTime) {
  const top = car.offTrack ? CAR.offTrackTopSpeed : CAR.topSpeed * car.skill;

  // Steering bites harder at speed, up to a point, then washes out.
  const speedFactor = Math.min(1, Math.abs(car.speed) / 260);
  const steer = drive.steer * CAR.steerRate * speedFactor * (car.speed < 0 ? -1 : 1);
  car.angle += steer * dt;

  if (drive.throttle > 0) {
    car.speed += CAR.accel * (car.offTrack ? 0.55 : 1) * dt;
  }
  if (drive.brake > 0) {
    car.speed -= CAR.brake * dt;
    if (car.speed < -CAR.reverseAccel * 0.9) car.speed = -CAR.reverseAccel * 0.9;
  }
  if (drive.throttle <= 0 && drive.brake <= 0) {
    // Coast down gently; rolling resistance is stronger on sand.
    const drag = car.offTrack ? 260 : 60;
    car.speed -= Math.sign(car.speed) * Math.min(Math.abs(car.speed), drag * dt);
  }
  if (car.offTrack) car.speed -= car.speed * CAR.offTrackDrag * dt * 0.35;
  if (car.speed > top) car.speed = top;
  if (car.speed < -CAR.reverseAccel) car.speed = -CAR.reverseAccel;

  // Velocity follows the heading, but grip is finite: the difference between
  // where the car points and where it travels is the drift.
  const grip = drive.handbrake ? CAR.handbrakeGrip : CAR.grip;
  const targetVx = Math.cos(car.angle) * car.speed;
  const targetVy = Math.sin(car.angle) * car.speed;
  const blend = Math.min(1, grip * dt);
  car.vx += (targetVx - car.vx) * blend;
  car.vy += (targetVy - car.vy) * blend;
  const slip = Math.hypot(car.vx - targetVx, car.vy - targetVy);
  car.drifting = slip > 90 && Math.abs(car.speed) > 200;

  car.x += car.vx * dt;
  car.y += car.vy * dt;

  // The track edge is a soft wall: clamp the car to it, bleed speed, scrape.
  const near = nearest(car.x, car.y, car.hint);
  car.hint = near.index;
  const limit = TRACK.halfWidth + TRACK.carMargin;
  car.offTrack = Math.abs(near.lateral) > TRACK.halfWidth - 6;
  car.scraping = false;
  if (Math.abs(near.lateral) > limit) {
    const over = Math.abs(near.lateral) - limit;
    const sign = Math.sign(near.lateral);
    const th = track.heading[near.index];
    car.x -= -Math.sin(th) * sign * over;
    car.y -= Math.cos(th) * sign * over;
    car.speed *= 0.82;
    car.vx *= 0.82;
    car.vy *= 0.82;
    car.scraping = true;
  }

  // Lap progress: distance along the loop plus completed laps. The wrap is
  // handled by measuring the signed step and folding it into (-L/2, L/2].
  const s = near.s;
  const prevS = car._s ?? s;
  let ds = s - prevS;
  if (ds < -track.length / 2) ds += track.length;
  if (ds > track.length / 2) ds -= track.length;
  car._s = s;
  if (Math.abs(ds) < 400) {
    car.progress += ds;
    const lap = Math.floor(car.progress / track.length) + 1;
    if (lap > car.lap && ds > 0) {
      car.lapTimes.push(raceTime - car.lapStart);
      car.lapStart = raceTime;
      car.lap = lap;
      const last = car.lapTimes[car.lapTimes.length - 1];
      if (car.bestLap === 0 || last < car.bestLap) car.bestLap = last;
    }
  }
}
