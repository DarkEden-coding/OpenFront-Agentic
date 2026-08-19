import { UnitType } from "../../../src/core/game/Game";
import type { BotContext } from "../../execution";

export function tick(ctx: BotContext): void {
  for (let i = 0; i < 50; i++) {
    if (ctx.warship.maybeSpawnWarship()) break;
  }
  ctx.warship.counterWarshipInfestation();

  if (ctx.player.unitCount(UnitType.Port) === 0) return;
  const enemies = ctx.game
    .players()
    .filter(
      (p) =>
        p !== ctx.player &&
        p.isAlive() &&
        !ctx.player.isFriendly(p) &&
        !ctx.player.sharesBorderWith(p),
    );
  const leader = enemies.sort((a, b) => b.numTilesOwned() - a.numTilesOwned())[0];
  if (leader === undefined) return;
  ctx.attack.sendAttack(leader, true);
}
