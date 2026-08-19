import { PlayerType, UnitType } from "../../../src/core/game/Game";
import { AttackExecution } from "../../../src/core/execution/AttackExecution";
import type { BotContext } from "../../execution";

function largestFront(ctx: BotContext) {
  return ctx.game
    .players()
    .filter(
      (p) =>
        p !== ctx.player &&
        !ctx.player.isFriendly(p) &&
        ctx.player.sharesBorderWith(p) &&
        p.type() !== PlayerType.Bot,
    )
    .sort((a, b) => b.numTilesOwned() - a.numTilesOwned())[0];
}

/** FFA: farm bots/TN, nation tactics, then commit the front once eco exists. */
export function tick(ctx: BotContext): void {
  ctx.attack.maybeAttack();
  ctx.attack.sendAttack(ctx.game.terraNullius());
  for (const n of ctx.player.nearby()) {
    if (!n.isPlayer() || ctx.player.isFriendly(n)) continue;
    if (n.type() === PlayerType.Bot) {
      ctx.attack.sendAttack(n, true);
      break;
    }
  }
  const front = largestFront(ctx);
  const leading = !ctx.game
    .players()
    .some((p) => p !== ctx.player && p.numTilesOwned() > ctx.player.numTilesOwned());
  if (
    !leading &&
    front !== undefined &&
    ctx.player.unitCount(UnitType.City) >= 2 &&
    ctx.player.troops() > front.troops()
  ) {
    const troops = ctx.player.troops() * 0.35;
    if (troops >= 1) {
      ctx.game.addExecution(new AttackExecution(troops, ctx.player, front.id()));
    }
  }
}
