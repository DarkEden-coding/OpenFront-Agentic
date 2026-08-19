import type { BotContext } from "../../execution";

/** Take empty land only when no weaker neighbor is in range. */
export function tick(ctx: BotContext): void {
  const hasEnemy = ctx
    .player.nearby()
    .some((n) => n.isPlayer() && !ctx.player.isFriendly(n));
  if (hasEnemy) return;
  ctx.attack.sendAttack(ctx.game.terraNullius());
}
