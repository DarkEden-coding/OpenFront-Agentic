import type { BotContext } from "../../execution";

/** Only fight if empty land is gone. */
export function tick(ctx: BotContext): void {
  if (ctx.attack.sendAttack(ctx.game.terraNullius())) return;
  ctx.attack.attackRandomTarget();
}
