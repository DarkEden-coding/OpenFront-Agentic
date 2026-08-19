import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import { Execution, Game, Player } from "../src/core/game/Game";
import { PseudoRandom } from "../src/core/PseudoRandom";
import { simpleHash } from "../src/core/Util";
import { NationAllianceBehavior } from "../src/core/execution/nation/NationAllianceBehavior";
import { NationEmojiBehavior } from "../src/core/execution/nation/NationEmojiBehavior";
import { NationNukeBehavior } from "../src/core/execution/nation/NationNukeBehavior";
import { NationStructureBehavior } from "../src/core/execution/nation/NationStructureBehavior";
import { NationWarshipBehavior } from "../src/core/execution/nation/NationWarshipBehavior";
import { AiAttackBehavior } from "../src/core/execution/utils/AiAttackBehavior";

export type BotContext = {
  game: Game;
  player: Player;
  random: PseudoRandom;
  attack: AiAttackBehavior;
  alliance: NationAllianceBehavior;
  structure: NationStructureBehavior;
  warship: NationWarshipBehavior;
  nuke: NationNukeBehavior;
};

export type BotBrain = {
  name: string;
  attackRate?: [number, number];
  triggerRatio?: number;
  reserveRatio?: number;
  expandRatio?: number;
  attack: (ctx: BotContext) => void;
  expand: (ctx: BotContext) => void;
  alliance: (ctx: BotContext) => void;
  build?: (ctx: BotContext) => void;
  navy?: (ctx: BotContext) => void;
  nuke?: (ctx: BotContext) => void;
};

const BOTS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "bots");

export function listBots(): string[] {
  return fs
    .readdirSync(BOTS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .concat("stock", "nation")
    .sort();
}

export async function loadBot(name: string): Promise<BotBrain | "stock"> {
  if (name === "stock" || name === "nation") return "stock";
  const file = path.join(BOTS_DIR, name, "bot.ts");
  if (!fs.existsSync(file)) {
    throw new Error(`unknown bot "${name}". Available: ${listBots().join(", ")}`);
  }
  const mod = (await import(pathToFileURL(file).href)) as { default: BotBrain };
  if (!mod.default?.attack || !mod.default?.expand || !mod.default?.alliance) {
    throw new Error(`${file} must default-export { name, attack, expand, alliance }`);
  }
  return mod.default;
}

export class CustomBotExecution implements Execution {
  private active = true;
  private random: PseudoRandom;
  private game: Game;
  private ctx: BotContext | null = null;
  private attackRate: number;
  private attackTick: number;

  constructor(
    private player: Player,
    private brain: BotBrain,
  ) {
    this.random = new PseudoRandom(simpleHash(player.id()));
    const [lo, hi] = brain.attackRate ?? [40, 80];
    this.attackRate = this.random.nextInt(lo, hi);
    this.attackTick = this.random.nextInt(0, this.attackRate);
  }

  activeDuringSpawnPhase(): boolean {
    return false;
  }

  init(mg: Game) {
    this.game = mg;
  }

  tick(ticks: number) {
    if (!this.player.isAlive()) {
      this.active = false;
      return;
    }
    if (!this.player.hasSpawned()) return;

    if (this.ctx === null) {
      this.ctx = this.makeContext();
      this.ctx.attack.forceSendAttack(this.game.terraNullius());
      return;
    }

    this.ctx.warship.trackShipsAndRetaliate();

    if (ticks % this.attackRate !== this.attackTick) {
      const offset = ticks % this.attackRate;
      const a = (this.attackTick + Math.floor(this.attackRate / 3)) % this.attackRate;
      const b = (this.attackTick + Math.floor((this.attackRate * 2) / 3)) % this.attackRate;
      if (offset === a || offset === b) {
        this.brain.build?.(this.ctx);
      }
      return;
    }

    this.brain.alliance(this.ctx);
    this.brain.build?.(this.ctx);
    this.brain.navy?.(this.ctx);
    this.brain.expand(this.ctx);
    this.brain.attack(this.ctx);
    this.brain.nuke?.(this.ctx);
  }

  private makeContext(): BotContext {
    const emoji = new NationEmojiBehavior(this.random, this.game, this.player);
    const alliance = new NationAllianceBehavior(
      this.random,
      this.game,
      this.player,
      emoji,
    );
    const attack = new AiAttackBehavior(
      this.random,
      this.game,
      this.player,
      this.brain.triggerRatio ?? 0.5,
      this.brain.reserveRatio ?? 0.3,
      this.brain.expandRatio ?? 0.15,
      alliance,
      emoji,
    );
    const warship = new NationWarshipBehavior(
      this.random,
      this.game,
      this.player,
      emoji,
    );
    return {
      game: this.game,
      player: this.player,
      random: this.random,
      attack,
      alliance,
      structure: new NationStructureBehavior(this.random, this.game, this.player),
      warship,
      nuke: new NationNukeBehavior(this.random, this.game, this.player, attack, emoji),
    };
  }

  isActive(): boolean {
    return this.active;
  }
}
