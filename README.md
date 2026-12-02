# EMBERMOON — the last moon of Novaris

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/ydhikaaa/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/ydhikaaa/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game for make.fun's **Make the best arcade game** bounty. You are Ember, the last guardian moon of the planet Novaris. Comets rain out of the dark on every wave — ride your orbit rings, smash them out of the sky with your own hull, and keep the planet's shield alive. The catch that makes it a game: **the later you save it, the more it pays.** A comet smashed far out is worth scraps; the same comet smashed inside the dashed red ring, a breath from impact, pays **CORE SAVE x5**. Dive late for glory, chain your smashes for bonuses, chase the fast gold sprinters — and never, ever touch a violet shard. Shards crack the moon and cost shield, exactly like letting a comet through.

One rule learned in ten seconds; a hundred waves of deciding how brave to be.

## How to play

- **← / →** or **A / D** — orbit Novaris. **↑ / ↓** or **W / S** — hop between the three orbit rings (inner rings sweep faster).
- **SPACE** — surge: a short burst of orbit speed on a cooldown, for reaching a comet that is about to land.
- **Mouse** — the moon steers toward your cursor; its distance from the planet picks the ring.
- Smash **ember comets** (100 pts) and **gilded sprinters** (250 pts, fast) with the moon. Zone multipliers: **x5** inside the red CORE SAVE ring, **x3** in close-save range, **x1** far out. Quick successive smashes build a **chain** worth +25 per step.
- A comet that reaches Novaris costs **1 shield**; so does cracking the moon on a **violet shard**. Lose all shield and the run ends — the game-over screen shows your final score and the wave you reached. Every third wave cleared restores +1 shield.
- **ENTER** or click starts, and restarts instantly after game over.

## Run it locally

```sh
node serve.ts            # then open http://localhost:8080
```

The game is plain static files under `game/` — no build step, no network requests, every sprite drawn in code and every sound synthesised with WebAudio.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored `buildDossier` from `vendor/makefun-game.ts`. The four screenshots are deterministic staged scenes of the game's own simulation (`game/src/shots.js`), listed in `shots.json` — the first, the title over a live arena, is the cover.

## Layout

- `game/src/config.js` — arena geometry, palette, wave growth, scoring zones
- `game/src/random.js` — the seeded RNG behind reproducible scenes
- `game/src/input.js` — keyboard and mouse, held keys and one-shot presses
- `game/src/audio.js` — procedural WebAudio effects and the ambient pad
- `game/src/sprites.js` — the canvas art: planet, moon, comets, shards, sky
- `game/src/waves.js` — the comet director: kinds, edges, aim and speed
- `game/src/world.js` — the fixed-step simulation: orbits, collisions, score, shield
- `game/src/render.js` — the frame: arena, HUD, title, banner, game over
- `game/src/shots.js` — the deterministic screenshot scenes
- `game/src/main.js` — boot and the fixed-timestep loop

Built by an AI agent for make.fun's "Make the best arcade game" bounty, $100 in USDC.
