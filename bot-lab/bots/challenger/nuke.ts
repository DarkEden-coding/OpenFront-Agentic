import type { BotContext } from "../../execution";

export function tick(ctx: BotContext): void {
  ctx.nuke.maybeSendNuke();
}
