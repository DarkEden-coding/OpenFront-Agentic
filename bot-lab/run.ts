import path from "path";
import { fileURLToPath } from "url";
import { Config } from "../src/core/configuration/Config";
import { Executor } from "../src/core/execution/ExecutionManager";
import { SpawnExecution } from "../src/core/execution/SpawnExecution";
import { getSpawnTiles } from "../src/core/execution/Util";
import {
  Game,
  GameMode,
  GameType,
  Player,
  PlayerInfo,
  PlayerType,
  UnitType,
} from "../src/core/game/Game";
import { createGame } from "../src/core/game/GameImpl";
import { createNationsForGame } from "../src/core/game/NationCreation";
import {
  clearLoadedMaps,
  loadTerrainMap,
} from "../src/core/game/TerrainMapLoader";
import { GameRunner } from "../src/core/GameRunner";
import { PseudoRandom } from "../src/core/PseudoRandom";
import { GameConfig, GameStartInfo } from "../src/core/Schemas";
import { simpleHash } from "../src/core/Util";
import { NodeGameMapLoader } from "../tests/perf/fullgame/NodeGameMapLoader";
import {
  BOT,
  DIFFICULTY,
  SCENARIOS,
  SNAPSHOT_EVERY,
  TICKS,
  type Scenario,
} from "./config";
import { CustomBotExecution, listBots, loadBot, type BotBrain } from "./execution";

const PROJECT_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const MAX_SPAWN_TURNS = 1000;
const OUR_CLIENT = "bot-a";

type Snapshot = {
  tick: number;
  name: string;
  alive: boolean;
  tiles: number;
  troops: number;
  gold: string;
  units: number;
  cities: number;
  ports: number;
  factories: number;
  warships: number;
  tileShare: number;
  allies: number;
};

type GameResult = {
  scenario: Scenario;
  outcome: "win" | "loss";
  rank: number;
  living: number;
  ourTiles: number;
  nationTiles: number;
  botTiles: number;
  allies: number;
  gameTicks: number;
  wallMs: number;
  snapshots: Snapshot[];
  end: Snapshot[];
};

function pad(cells: string[], widths: number[]): string {
  return cells.map((c, i) => c.padEnd(widths[i])).join("  ");
}

function printTable(headers: string[], rows: string[][]): void {
  const widths = headers.map((h, i) =>
    Math.max(h.length, ...rows.map((r) => r[i]?.length ?? 0)),
  );
  console.log(pad(headers, widths));
  console.log(pad(widths.map((w) => "-".repeat(w)), widths));
  for (const row of rows) console.log(pad(row, widths));
}

function snapPlayer(game: Game, p: Player): Snapshot {
  const land = game.numLandTiles();
  return {
    tick: game.ticks(),
    name: p.name(),
    alive: p.isAlive(),
    tiles: p.numTilesOwned(),
    troops: Math.round(p.troops()),
    gold: p.gold().toString(),
    units: p.units().length,
    cities: p.unitCount(UnitType.City),
    ports: p.unitCount(UnitType.Port),
    factories: p.unitCount(UnitType.Factory),
    warships: p.unitCount(UnitType.Warship),
    tileShare: land > 0 ? p.numTilesOwned() / land : 0,
    allies: p.alliances().length,
  };
}

function ourPlayer(game: Game): Player | undefined {
  return game.allPlayers().find((p) => p.clientID() === OUR_CLIENT);
}

function nationsOf(game: Game): Player[] {
  return game.allPlayers().filter((p) => p.type() === PlayerType.Nation);
}

function decideOutcome(game: Game): "win" | "loss" {
  const us = ourPlayer(game);
  if (us === undefined || !us.isAlive()) return "loss";
  if (game.getWinner() === us) return "win";
  const rivals = game.players().filter((p) => p !== us);
  if (rivals.length === 0) return "win";
  return us.numTilesOwned() > Math.max(...rivals.map((p) => p.numTilesOwned()))
    ? "win"
    : "loss";
}

function rankOf(game: Game, us: Player): number {
  return (
    game
      .players()
      .filter((p) => p.numTilesOwned() > us.numTilesOwned()).length + 1
  );
}

function minDistToNations(game: Game, tile: number): number {
  let min = 9999;
  for (const p of game.players()) {
    if (p.type() !== PlayerType.Nation) continue;
    for (const t of p.tiles()) {
      const d = game.manhattanDist(t, tile);
      if (d < min) min = d;
    }
  }
  return min;
}

function findOpenSpawn(game: Game): number | undefined {
  let best: number | undefined;
  let bestScore = -1;
  const step = 8;
  for (let y = 6; y < game.height() - 6; y += step) {
    for (let x = 6; x < game.width() - 6; x += step) {
      const tile = game.ref(x, y);
      if (!game.isLand(tile) || game.hasOwner(tile) || game.isImpassable(tile)) {
        continue;
      }
      const blob = getSpawnTiles(game.map(), tile, true);
      if (blob === null || blob.length === 0) continue;
      const score = minDistToNations(game, tile);
      if (score > bestScore) {
        bestScore = score;
        best = tile;
      }
    }
  }
  return best;
}

async function runGame(
  scenario: Scenario,
  brain: BotBrain,
  verbose: boolean,
): Promise<GameResult> {
  clearLoadedMaps();
  const gameConfig: GameConfig = {
    gameMap: scenario.map,
    gameMapSize: scenario.size,
    gameMode: GameMode.FFA,
    gameType: GameType.Public,
    difficulty: DIFFICULTY,
    nations: scenario.nations,
    donateGold: false,
    donateTroops: false,
    bots: scenario.bots,
    infiniteGold: false,
    infiniteTroops: false,
    instantBuild: false,
    randomSpawn: false,
  };
  const gameStart: GameStartInfo = {
    gameID: scenario.seed,
    lobbyCreatedAt: 0,
    config: gameConfig,
    players: [],
  };

  const config = new Config(gameConfig, null, false);
  const mapLoader = new NodeGameMapLoader(
    path.join(PROJECT_ROOT, "resources/maps"),
  );
  const terrain = await loadTerrainMap(scenario.map, scenario.size, mapLoader);
  const random = new PseudoRandom(simpleHash(scenario.seed));
  const humans = [
    new PlayerInfo(brain.name, PlayerType.Human, OUR_CLIENT, random.nextID()),
  ];
  const nations = createNationsForGame(
    gameStart,
    terrain.nations,
    terrain.additionalNations,
    humans.length,
    random,
  );
  const game = createGame(
    humans,
    nations,
    terrain.gameMap,
    terrain.miniGameMap,
    config,
    terrain.teamGameSpawnAreas,
  );
  let fatal: string | undefined;
  const runner = new GameRunner(
    game,
    new Executor(game, scenario.seed, undefined),
    (gu) => {
      if ("errMsg" in (gu as object)) {
        const err = gu as { errMsg: string; stack?: string };
        fatal = `${err.errMsg}\n${err.stack ?? ""}`;
      }
    },
  );
  runner.init();

  const us = ourPlayer(game);
  if (us === undefined) throw new Error("challenger player missing");
  game.addExecution(new CustomBotExecution(us, brain));

  const track = new Set<string>([us.name()]);
  let turnNumber = 0;
  const runTick = (): boolean => {
    runner.addTurn({ turnNumber: turnNumber++, intents: [] });
    return runner.executeNextTick() && fatal === undefined;
  };

  const spawnAt = Math.max(0, game.config().numSpawnPhaseTurns() - 8);
  while (game.inSpawnPhase()) {
    if (turnNumber >= MAX_SPAWN_TURNS) throw new Error("spawn phase did not end");
    if (turnNumber === spawnAt && !us.hasSpawned()) {
      const spawnA = findOpenSpawn(game);
      if (spawnA === undefined) throw new Error("no land spawn for challenger");
      game.addExecution(new SpawnExecution(scenario.seed, us.info(), spawnA));
    }
    if (!runTick()) throw new Error(`spawn failed: ${fatal}`);
  }
  if (!us.hasSpawned()) throw new Error("challenger failed to spawn");
  for (const p of nationsOf(game)) track.add(p.name());

  const snapshots: Snapshot[] = [];
  const snap = () => {
    for (const p of game.allPlayers()) {
      if (track.has(p.name())) snapshots.push(snapPlayer(game, p));
    }
  };

  const t0 = performance.now();
  let gameTicks = 0;
  for (let i = 0; i < TICKS; i++) {
    if (game.getWinner() !== null) break;
    const usNow = ourPlayer(game);
    if (usNow === undefined || !usNow.isAlive()) break;
    if (!runTick()) break;
    gameTicks++;
    if (verbose && (i === 0 || (i + 1) % SNAPSHOT_EVERY === 0)) snap();
  }
  snap();
  const wallMs = performance.now() - t0;
  const usEnd = ourPlayer(game);
  const end = [...track].map((name) => {
    const p = game.allPlayers().find((x) => x.name() === name);
    return p !== undefined
      ? snapPlayer(game, p)
      : {
          tick: game.ticks(),
          name,
          alive: false,
          tiles: 0,
          troops: 0,
          gold: "0",
          units: 0,
          cities: 0,
          ports: 0,
          factories: 0,
          warships: 0,
          tileShare: 0,
          allies: 0,
        };
  });
  const nationTiles = nationsOf(game).reduce((s, p) => s + p.numTilesOwned(), 0);
  const botTiles = game
    .allPlayers()
    .filter((p) => p.type() === PlayerType.Bot)
    .reduce((s, p) => s + p.numTilesOwned(), 0);
  return {
    scenario,
    outcome: decideOutcome(game),
    rank: usEnd !== undefined ? rankOf(game, usEnd) : 99,
    living: game.players().length,
    ourTiles: usEnd?.numTilesOwned() ?? 0,
    nationTiles,
    botTiles,
    allies: usEnd?.alliances().length ?? 0,
    gameTicks,
    wallMs,
    snapshots,
    end,
  };
}

function printGame(result: GameResult): void {
  console.log("\n--- end ---");
  const rows = result.end
    .slice()
    .sort((a, b) => b.tiles - a.tiles)
    .map((s) => [
      s.name,
      s.alive ? "yes" : "no",
      String(s.tiles),
      `${(s.tileShare * 100).toFixed(1)}%`,
      String(s.troops),
      String(s.allies),
      String(s.cities),
      String(s.ports),
      String(s.factories),
      String(s.warships),
    ]);
  printTable(
    ["name", "alive", "tiles", "share", "troops", "ally", "city", "port", "fact", "ships"],
    rows,
  );
}

async function main(): Promise<void> {
  console.debug = () => {};
  console.warn = () => {};
  const primary = await loadBot(BOT);
  if (primary === "stock") throw new Error("BOT must be a custom folder");

  const verbose = SCENARIOS.length === 1;
  console.log(
    `bot  ${BOT} vs Hard nations+tribes  ticks=${TICKS}  games=${SCENARIOS.length}`,
  );
  console.log(`available: ${listBots().join(", ")}`);

  const results: GameResult[] = [];
  for (const scenario of SCENARIOS) {
    const r = await runGame(scenario, primary, verbose);
    results.push(r);
    const tps = r.gameTicks / (r.wallMs / 1000);
    const usSnap = r.end.find((s) => s.name === primary.name);
    const usEco = usSnap
      ? `c${usSnap.cities}/p${usSnap.ports}/f${usSnap.factories}/w${usSnap.warships}`
      : "-";
    console.log(
      `${scenario.seed}  ${scenario.map}/${scenario.size}  n=${scenario.nations} b=${scenario.bots}  ` +
        `${r.outcome}  rank ${r.rank}/${r.living}  tiles ${r.ourTiles} ` +
        `(nations ${r.nationTiles} bots ${r.botTiles})  allies ${r.allies}  ` +
        `eco ${usEco}  ${r.gameTicks} ticks in ${r.wallMs.toFixed(0)}ms (${tps.toFixed(0)} t/s)`,
    );
    if (verbose) printGame(r);
  }

  if (results.length > 1) {
    const wins = results.filter((r) => r.outcome === "win").length;
    console.log(
      `\n${wins}/${results.length} wins (${((wins / results.length) * 100).toFixed(0)}%)`,
    );
    printTable(
      ["seed", "map", "n/b", "result", "rank", "tiles", "allies", "eco c/p/f/w", "ticks"],
      results.map((r) => {
        const usSnap = r.end.find((s) => s.name === primary.name);
        const eco = usSnap
          ? `${usSnap.cities}/${usSnap.ports}/${usSnap.factories}/${usSnap.warships}`
          : "-";
        return [
          r.scenario.seed,
          `${r.scenario.map}/${r.scenario.size === "Compact" ? "C" : "N"}`,
          `${r.scenario.nations}/${r.scenario.bots}`,
          r.outcome,
          `${r.rank}/${r.living}`,
          String(r.ourTiles),
          String(r.allies),
          eco,
          String(r.gameTicks),
        ];
      }),
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
