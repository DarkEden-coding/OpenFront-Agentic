import type { BotContext } from "../../execution";

/** Ally with anyone weaker; reject stronger neighbors. */
export function tick(ctx: BotContext): void {
  for (const req of ctx.player.incomingAllianceRequests()) {
    if (req.requestor().numTilesOwned() < ctx.player.numTilesOwned()) {
      req.accept();
    } else {
      req.reject();
    }
  }
}
