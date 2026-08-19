import { UnitType } from "../../../src/core/game/Game";
import { ConstructionExecution } from "../../../src/core/execution/ConstructionExecution";
import { randTerritoryTileArray } from "../../../src/core/execution/nation/NationUtils";
import type { BotContext } from "../../execution";

function tryBuild(ctx: BotContext, type: UnitType): boolean {
  if (ctx.game.config().isUnitDisabled(type)) return false;
  if (ctx.player.gold() < ctx.game.unitInfo(type).cost(ctx.game, ctx.player)) {
    return false;
  }
  for (const tile of randTerritoryTileArray(
    ctx.random,
    ctx.game,
    ctx.player,
    40,
  )) {
    const at = ctx.player.canBuild(type, tile);
    if (at !== false) {
      ctx.game.addExecution(
        new ConstructionExecution(ctx.player, type, at),
      );
      return true;
    }
  }
  return false;
}

/** City, then factory (before ports so the shared cost stays 125k), then nation placer. */
export function tick(ctx: BotContext): void {
  if (ctx.player.unitCount(UnitType.City) === 0) {
    tryBuild(ctx, UnitType.City);
    return;
  }
  if (ctx.player.unitCount(UnitType.Factory) === 0) {
    tryBuild(ctx, UnitType.Factory);
    return;
  }
  ctx.structure.handleStructures();
}
