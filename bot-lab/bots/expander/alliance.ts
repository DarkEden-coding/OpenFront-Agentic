import type { BotContext } from "../../execution";

export function tick(ctx: BotContext): void {
  for (const req of ctx.player.incomingAllianceRequests()) {
    req.accept();
  }
}
