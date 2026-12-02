# Apex Circuit — a racing game

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/Huayanyan1025/racing-game/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/Huayanyan1025/racing-game/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

A complete 2D top-down racing game for the make.fun best-racing-game bounty.
Race the red car round the Apex Circuit for 3 laps against three rivals,
through corners that reward braking early. Grass is slow, the wall scrapes
speed off, and a lap only counts when every gate round the loop was passed
in order — no corner-cutting.

## How to play

- **Accelerate:** Up / W. **Brake:** Down / S. **Steer:** Left / Right or A / D.
- **Start:** Enter or click. **Restart:** R. **Pause:** P.
- The HUD shows the lap (1/3), speed in km/h, race time, best lap and your
  position out of 4, plus a live minimap of the circuit.
- Cross the chequered start/finish line after lap 3 for the settlement:
  final time, best lap, finishing position and score.

## Run locally

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/` is plain static files.

## Screenshots

The screenshots in `screenshots/` are real renders of the game in a
browser, staged with `?shot=start|play|race|end&seed=1` (see `shots.json`).

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
