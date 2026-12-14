# Lantern Tide — read-the-bite tension reeling across 24 species, 4 spots, 4 weathers and a 12-quest ledger

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/ziberwew/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/ziberwew/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A three-day lantern festival fishing game in the browser. Each day gives you
14 casts of light and a coin quota of catch (190c → 400c → 680c); meet the
final day and one more to win the festival, and chase an S grade by landing
The Old Lantern Koi on the last night.

**How it plays**

- **Spots and times matter** — 4 spots (Lantern Pier, Reed Marsh, Sunken Bell
  Reef, Moonlit Deep), 4 day phases (dawn/noon/dusk/night) and 4 weathers
  (clear, soft rain, sea fog, golden hour) reshape the bite table for all
  24 species. Aim Surface / Mid-water / Deep with W/S; cast into the gold
  feeding ripple for rarer fish.
- **Read the bite, don't mash** — nibbles are lies and striking at one scares
  the fish; strike on the red **!** within half a second for a perfect hook.
- **Tension-fight reeling** — the fish rests, telegraphs, surges and thrashes.
  Reel in the green zone, ease off through the runs, or the line snaps.
- **A ledger worth reading** — day log, 24-species journal with spot/hour/
  depth hints, a market (5 rods, 5 baits, daily price multiplier) and
  12 quests paying out as you fill them.

Keyboard and mouse, synthesized WebAudio sound, no network requests, no
libraries — hand-drawn canvas art in a dusk-lantern woodblock style.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
# hand-in program (copies game/ + screenshots/ and writes dossier.json):
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Source layout: `game/src/data.js` (species/spots/gear/quests),
`game/src/engine.js` (pure bite table, fight, market, autopilot),
`game/src/render.js` (canvas scene), `game/src/main.js` (controller, HUD,
screenshot staging), `game/src/audio.js` (synthesized sound).

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
