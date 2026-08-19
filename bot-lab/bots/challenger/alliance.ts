import { PlayerType } from "../../../src/core/game/Game";
import { AllianceRequestExecution } from "../../../src/core/execution/alliance/AllianceRequestExecution";
import type { BotContext } from "../../execution";

function tileLeader(ctx: BotContext) {
  return ctx.game
    .players()
    .filter((p) => p !== ctx.player)
    .sort((a, b) => b.numTilesOwned() - a.numTilesOwned())[0];
}

/** Ally everyone except the tile leader so we can focus the crown. */
export function tick(ctx: BotContext): void {
  const leader = tileLeader(ctx);
  if (leader !== undefined) {
    for (const req of ctx.player.incomingAllianceRequests()) {
      if (req.requestor() === leader) req.reject();
    }
  }
  ctx.alliance.handleAllianceRequests();
  ctx.alliance.handleAllianceExtensionRequests();

  for (const p of ctx.game.players()) {
    if (p === ctx.player || p === leader || p.type() === PlayerType.Bot) continue;
    if (!ctx.player.canSendAllianceRequest(p)) continue;
    ctx.game.addExecution(new AllianceRequestExecution(ctx.player, p.id()));
  }
}
