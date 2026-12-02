// The race itself: title screen, countdown, three laps against three rivals,
// and the results. Holds the cars, the clock, skid marks and sparks, and
// answers the questions the renderer and the screenshots ask.
import { CAR, PLAYER, RACE, RIVALS } from './config.js';
import { makeCar, stepCar } from './car.js';
import { gapSeconds, positions, rivalDrive } from './rivals.js';
import { bendAhead, gridSlot, track } from './track.js';
import { mulberry32 } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_COUNTDOWN = 'countdown';
export const SCREEN_RACE = 'race';
export const SCREEN_FINISH = 'finish';

export function makeRace(seed) {
  const rng = mulberry32(seed);
  // Shuffle the grid: the player starts somewhere in the pack, never last
  // by design — the rivals take the remaining slots in skill order.
  const order = [0, 1, 2, 3].sort(() => rng() - 0.5);
  const playerSlot = order.indexOf(0);
  const cars = [];
  const player = makeCar({ ...PLAYER, skill: 1 }, gridSlot(playerSlot));
  cars.push(player);
  const rivalSpecs = [...RIVALS].sort((a, b) => b.skill - a.skill);
  let rivalIndex = 0;
  for (let i = 0; i < 4; i++) {
    if (i === playerSlot) continue;
    cars.push(makeCar(rivalSpecs[rivalIndex], gridSlot(i)));
    rivalIndex++;
  }

  const race = {
    screen: SCREEN_TITLE,
    cars,
    player,
    seed,
    time: 0, // race clock, runs only after GO
    countdown: 0, // seconds into the countdown
    countdownStep: -1,
    finished: false,
    results: null,
    skids: [], // {x1,y1,x2,y2,life} rear-tyre marks, fading
    sparks: [], // {x,y,vx,vy,life} edge-scrape sparks
    message: '', // centre-screen banner, e.g. FINAL LAP
    messageTime: 0,
    warnCorner: false, // a sharp bend is coming: show BRAKE!
    muted: false,
    update(dt, drive, audio) {
      if (this.screen === SCREEN_COUNTDOWN) {
        this.countdown += dt;
        const step = Math.floor(this.countdown / RACE.countdownStep);
        if (step !== this.countdownStep) {
          this.countdownStep = step;
          if (step < 3 && audio) audio.countdown(3 - step);
        }
        if (this.countdown >= RACE.countdownStep * 3) {
          this.screen = SCREEN_RACE;
          if (audio) audio.countdown(0);
        }
        return;
      }
      if (this.screen !== SCREEN_RACE) return;
      this.time += dt;
      if (this.messageTime > 0) this.messageTime -= dt;

      // The player drives; the rivals drive themselves.
      stepCar(this.player, drive, dt, this.time);
      for (const car of this.cars) {
        if (car === this.player) continue;
        stepCar(car, rivalDrive(car, this.player, dt), dt, this.time);
      }

      // Skid marks from the player's rear tyres while drifting.
      const p = this.player;
      if (p.drifting) {
        const back = { x: p.x - Math.cos(p.angle) * 16, y: p.y - Math.sin(p.angle) * 16 };
        const side = { x: -Math.sin(p.angle), y: Math.cos(p.angle) };
        for (const s of [-9, 9]) {
          this.skids.push({
            x1: back.x + side.x * s,
            y1: back.y + side.y * s,
            x2: back.x + side.x * s - p.vx * dt,
            y2: back.y + side.y * s - p.vy * dt,
            life: 1,
          });
        }
      }
      for (const s of this.skids) s.life -= dt * 0.08;
      this.skids = this.skids.filter((s) => s.life > 0);
      if (this.skids.length > 900) this.skids.splice(0, this.skids.length - 900);

      // Sparks when any car scrapes the edge.
      for (const car of this.cars) {
        if (car.scraping && Math.random() < 0.5) {
          this.sparks.push({
            x: car.x,
            y: car.y,
            vx: (Math.random() - 0.5) * 160,
            vy: (Math.random() - 0.5) * 160,
            life: 0.4,
          });
        }
      }
      for (const s of this.sparks) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt;
      }
      this.sparks = this.sparks.filter((s) => s.life > 0);

      // FINAL LAP banner the first time the player starts the last lap.
      if (p.lap === RACE.laps && !this._finalAnnounced) {
        this._finalAnnounced = true;
        this.message = 'FINAL LAP';
        this.messageTime = 2;
      }
      // Warn about the hairpin while it is a few seconds ahead.
      const bend = bendAhead(p.hint >= 0 ? p.hint : 0, 55);
      this.warnCorner = Math.abs(bend) > 0.55 && Math.abs(p.speed) > 380;

      // The race ends for the player at the line; rivals keep their order.
      if (p.lap > RACE.laps && !p.finished) {
        p.finished = true;
        p.finishTime = this.time;
        this.finish(audio);
      }
      // If a rival laps the line first, they wait in the results too.
      for (const car of this.cars) {
        if (car !== p && car.lap > RACE.laps && !car.finished) {
          car.finished = true;
          car.finishTime = this.time;
        }
      }
    },
    finish(audio) {
      this.finished = true;
      const order = positions(this.cars);
      const place = order.indexOf(this.player) + 1;
      // A rival still on track when the player finishes gets a projected
      // time from the distance it has left, not the player's time.
      const raceDistance = RACE.laps * track.length;
      const timeOf = (car) => {
        if (car.finishTime) return car.finishTime;
        const left = Math.max(0, raceDistance - car.progress);
        return this.time + left / Math.max(120, car.speed);
      };
      this.results = {
        place,
        order: order.map((car) => ({
          name: car.name,
          color: car.color,
          time: timeOf(car),
          bestLap: car.bestLap,
        })),
        totalTime: this.player.finishTime || this.time,
        bestLap: this.player.bestLap,
      };
      this.screen = SCREEN_FINISH;
      if (audio) audio.fanfare();
    },
    startCountdown(audio) {
      this.screen = SCREEN_COUNTDOWN;
      this.countdown = 0;
      this.countdownStep = -1;
      if (audio) audio.ensure();
    },
    restart() {
      const fresh = makeRace(this.seed + 1);
      Object.assign(this, fresh);
    },
    positionOf(car) {
      return positions(this.cars).indexOf(car) + 1;
    },
    gapToAhead(car) {
      const order = positions(this.cars);
      const i = order.indexOf(car);
      if (i === 0) return 0;
      return gapSeconds(order[i - 1], car);
    },
    lapText(car) {
      return `LAP ${Math.min(car.lap, RACE.laps)}/${RACE.laps}`;
    },
    speedKmh(car) {
      return Math.round(Math.abs(car.speed) * CAR.kmh);
    },
    countdownText() {
      const step = Math.floor(this.countdown / RACE.countdownStep);
      return step < 3 ? String(3 - step) : 'GO!';
    },
  };
  return race;
}
