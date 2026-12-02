// The rival drivers: each one steers at a lookahead point on the racing line
// and brakes for the bend it can see coming. Skill sets top speed and how
// late they brake; a light rubber band keeps the field close for a whole race.
import { CAR } from './config.js';
import { bendAhead, linePoint } from './track.js';

const LOOKAHEAD = 26; // samples ahead to aim at (~200 world units)
const BRAKE_LOOKAHEAD = 60; // samples ahead to read the bend

/** The drive input { throttle, brake, steer, handbrake } for one rival. */
export function rivalDrive(car, player, dt) {
  void dt;
  const hint = car.hint >= 0 ? car.hint : 0;
  const target = linePoint(hint, LOOKAHEAD, car.lateral);
  const dx = target.x - car.x;
  const dy = target.y - car.y;
  const want = Math.atan2(dy, dx);
  let diff = want - car.angle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const steer = Math.max(-1, Math.min(1, diff * 2.2));

  // Corner speed: the sharper the bend ahead, the slower the target.
  const bend = Math.abs(bendAhead(hint, BRAKE_LOOKAHEAD));
  const cornerSpeed = CAR.topSpeed * (1 - Math.min(0.62, bend * 0.9));
  let targetSpeed = Math.min(CAR.topSpeed * car.skill, cornerSpeed);

  // Rubber band: a rival a long way behind the player finds a little extra,
  // and one far ahead eases off, so the field stays close.
  const gap = player.progress - car.progress;
  targetSpeed += Math.max(-40, Math.min(55, gap * 0.02));

  const drive = { throttle: 0, brake: 0, steer, handbrake: false };
  if (car.speed < targetSpeed) drive.throttle = 1;
  else if (car.speed > targetSpeed + 30) drive.brake = 1;
  // A rival that has spun onto the sand steers back toward the centreline.
  if (car.offTrack && Math.abs(car.speed) < 120) drive.throttle = 1;
  return drive;
}

/** Rank cars by total progress, best first. */
export function positions(cars) {
  return [...cars].sort((a, b) => b.progress - a.progress);
}

/** The gap in seconds between two cars, from their progress and speeds. */
export function gapSeconds(ahead, behind) {
  const speed = Math.max(80, behind.speed);
  return Math.max(0, (ahead.progress - behind.progress) / speed);
}
