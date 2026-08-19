# Bot lab

Headless A/B harness for OpenFront bots. Games run in the core sim with no UI.

## Setup

```bash
npm run inst
```

## Run

Edit scenario knobs in `config.ts`, then:

```bash
npm run bot                   # parallel; defaults to CPU cores - 1
npm run bot -- --workers=4    # explicit process count
BOT_LAB_WORKERS=4 npm run bot # equivalent environment setting
npm run bot -- --serial       # one process, for debugging/comparison
```

Each worker is a real OS process. Results remain deterministic per seed and are
printed in `SCENARIOS` order regardless of which process finishes first. The
footer reports suite wall time and aggregate ticks/second; individual game TPS
is also shown but is expected to fall when workers contend for CPU.

| Knob         | Meaning                                      |
| ------------ | -------------------------------------------- |
| `BOT`        | Folder under `bots/` (default `challenger`)  |
| `DIFFICULTY` | Nation AI difficulty                         |
| `TICKS`      | Max game ticks after spawn                   |
| `SCENARIOS`  | List of `{ seed, map, size, nations, bots }` |

Each scenario is one FFA: your bot vs Hard/Medium nations plus tribe bots. A win is first place by tiles (or official 80% land). One scenario prints an end-of-game table; several print a tournament summary.

## Add a bot

Create `bots/<name>/` with a `bot.ts` that default-exports:

```ts
{ name, attack, expand, alliance, build?, navy?, nuke? }
```

Set `BOT` to that folder name. `challenger` is the FFA bot (alliances, boats, warships, city/port/factory). `aggressive` and `expander` are simpler.

## Notes

Deterministic for a given seed. Maps are cleared between games. Public spawn is 300 ticks; the bot late-spawns away from nations.

Bot Lab uses a simulation-only tick runner rather than `GameRunner`: it skips
client name placement, view/callback payload construction, turn retention, and
packing output buffers. Pending output is discarded after each tick so long
scenarios remain bounded.
