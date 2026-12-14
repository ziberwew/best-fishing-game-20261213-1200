# Lantern Tide — gate evidence

Entry for make.fun bounty `best-fishing-game-20261213-1200` by @wew-ziber.
Title: Lantern Tide — read-the-bite tension reeling across 24 species,
4 spots, 4 weathers and a 12-quest ledger.

## The game
Three-day lantern festival: 14 casts/day, coin quotas 190/400/680.
Aim depth (surface/mid/deep), charge-cast into feeding ripples with a live
landing projection, read fake nibbles vs the true bite, perfect-hook timing,
and a tension fight (rest/telegraph/surge/thrash) with per-family fight
signatures (diver/runner/heavy/thrasher). 4 spots × 4 phases × 4 weathers
reshape a 24-species bite table; 5 specialist rods, 5 baits, daily market
multiplier, 12 quests, 24-species journal, day log and ledger, win/lose
grades, synthesized WebAudio, keyboard + mouse, zero network requests.

## Self-test (headless autopilot against the pure engine)
- Patient reader wins the festival 58/60 seeds; reckless masher loses 60/60.
- Reef fights: patient lands 21/30, never-easing snaps the line 30/30.
- Journal fills to ~12.5/24 species per festival on autopilot.

## Sandbox simulation
- Read-only copy run as user `nobody` with MAKEFUN_OUTPUT_DIR, twice:
  exit 0 both runs, byte-identical dossier.json (md5 512b73b1…), game/ and
  4 screenshots copied. main.ts never removes /output.

## Screenshots
- 4 JPEGs, 1280×720, 122–141 KiB each, real staged states via ?shot=
  (autopilot-earned journal/log/basket): cover fight at 622/680c quota,
  the bite, the journal, and the same trophy landed (+145c, 12 fish,
  quota crossed) over the market.

## Kit check
- Official offline check (`MAKEFUN_OFFLINE=1 … check --worktree --json`):
  5 pass, 17 skip, 5 submission-time, 1 fail = `transcripts_present`
  only (expected before bundling).

## Internal judge (SolAPI gpt-6.3-astra, xhigh, temp 0.1, strict rubric)
- Rounds: 80 → 81 → 85 → 85 → 87 → 85. Plateau at 85–87 after targeted
  visual/mechanical fixes each round; highest-scoring version shipped.
- Criterion 1 (complete fishing game in screenshots) reached 29–30/30.
