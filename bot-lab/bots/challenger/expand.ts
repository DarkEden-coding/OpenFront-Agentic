import type { BotContext } from "../../execution";

export function tick(ctx: BotContext): void {
  ctx.attack.sendAttack(ctx.game.terraNullius());
}
