# Bot lab

Headless A/B harness for OpenFront bots. Games run in the core sim with no UI.

## Setup

```bash
npm run inst
```

## Run

Edit knobs in `config.ts` (no CLI flags), then:

```bash
npm run bot
```

| Knob | Meaning |
| --- | --- |
| `BOT` | Folder under `bots/` (default `challenger`) |
| `DIFFICULTY` | Nation AI difficulty |
| `TICKS` | Max game ticks after spawn |
| `SCENARIOS` | List of `{ seed, map, size, nations, bots }` |

Each scenario is one FFA: your bot vs Hard/Medium nations plus tribe bots. A win is first place by tiles (or official 80% land). One scenario prints an end-of-game table; several print a tournament summary.

## Add a bot

Create `bots/<name>/` with a `bot.ts` that default-exports:

```ts
{ name, attack, expand, alliance, build?, navy?, nuke? }
```

Set `BOT` to that folder name. `challenger` is the FFA bot (alliances, boats, warships, city/port/factory). `aggressive` and `expander` are simpler.

## Notes

Deterministic for a given seed. Maps are cleared between games. Public spawn is 300 ticks; the bot late-spawns away from nations.
