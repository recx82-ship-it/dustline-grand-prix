// Dustline Grand Prix — boot and game loop. ?seed=N fixes the grid and the
// decorations. ?shot=start|race|drift|finish (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { VIEW } from './config.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import { makeRace, SCREEN_FINISH, SCREEN_RACE, SCREEN_TITLE } from './race.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const shot = params.get('shot');

const input = makeInput(canvas);
input.attach();
const audio = makeAudio();
const race = makeRace(seed);
let paused = false;
let shotCamera = null;

function setStatus(text) {
  if (status) status.textContent = text;
}

function runShot(name) {
  shotCamera = stageShot(race, name);
  render(ctx, race, input, shotCamera);
  render(ctx, race, input, shotCamera);
  setStatus(`Dustline Grand Prix screenshot: ${name}`);
  window.__shotReady = true;
}

if (shot !== null) {
  runShot(shot);
} else {
  let last = performance.now();
  let announced = '';
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    // Pause toggles with P; M mutes; R restarts from the results screen.
    if (input.pressed('p', 'P')) paused = !paused;
    if (input.pressed('m', 'M')) {
      audio.ensure();
      race.muted = audio.toggleMute();
    }
    if (race.screen === SCREEN_FINISH && input.pressed('r', 'R')) {
      race.restart();
      paused = false;
    }
    if (input.pressed('Enter')) {
      if (race.screen === SCREEN_TITLE) race.startCountdown(audio);
      else if (race.screen === SCREEN_FINISH) race.restart();
    }
    const clicked = input.clickedButton();
    if (clicked === 'start') race.startCountdown(audio);
    else if (clicked === 'again') race.restart();

    if (!paused) {
      race.update(dt, input.drive(), audio);
      audio.update(race.player.speed, race.player.drifting, race.screen === SCREEN_RACE);
    }
    input.justPressed.clear();

    render(ctx, race, input, null);

    const line =
      race.screen === SCREEN_TITLE
        ? 'Dustline Grand Prix. Press Enter or click Start Race.'
        : race.screen === SCREEN_FINISH
          ? `Race complete. You finished P${race.results.place}. Press R to race again.`
          : `Lap ${Math.min(race.player.lap, 3)} of 3, P${race.positionOf(race.player)} of 4, ${race.speedKmh(race.player)} kilometres per hour.`;
    if (line !== announced) {
      announced = line;
      setStatus(line);
    }
    requestAnimationFrame(frame);
  }
  // Track just-pressed keys for the toggles above.
  window.addEventListener('keydown', (e) => {
    input.justPressed.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  });
  requestAnimationFrame(frame);
}
