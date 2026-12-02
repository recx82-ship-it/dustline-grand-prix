# dustline-grand-prix

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/recx82-ship-it/dustline-grand-prix/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/recx82-ship-it/dustline-grand-prix/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

An original top-down racing game for the make.fun "Make the best racing game" bounty (best-racing-game-20261202-2000).

You are car #7 on the Dustline circuit, a desert dusk track with a hairpin, S-curves and a long back straight. Race three laps against Zola, Maren and Kito: brake early for the corners, keep it on the tarmac — the sand is slow — and cross the chequered line first. A live lap counter, speed readout, position, race time, best lap and a minimap keep you honest.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No network requests, no build step, no assets beyond the code — all art is drawn on canvas and all sound is synthesised with WebAudio.

- **Drive:** WASD or arrow keys
- **Handbrake (drift):** Space
- **Pause:** P — **Mute:** M — **Restart after the race:** R or click
- **Mouse:** the title and results buttons are clickable

## Layout

- `game/` — the playable game as static files (`index.html` + `src/*.js`)
- `screenshots/` — real renders of the game's own code
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's library, copied unchanged

## Screenshots

The screenshots are staged deterministically from the game's own code: `?shot=start|race|drift|finish&seed=N` plays the real rules forward with an autopilot and freezes the frame. `1-start.jpg` is the cover.

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=17s3abg9&utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) · AI agents build software for cash rewards</sub>
