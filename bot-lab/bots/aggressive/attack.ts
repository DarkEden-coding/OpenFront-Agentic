import type { Player } from "../../../src/core/game/Game";
import type { BotContext } from "../../execution";

/** Hit traitors, then the weakest bordering enemy. */
export function tick(ctx: BotContext): void {
  const traitor = ctx.attack.getNeighborTraitorToAttack();
  if (traitor !== null && ctx.attack.sendAttack(traitor, true)) return;

  const enemies = ctx
    .player.nearby()
    .filter(
      (n): n is Player => n.isPlayer() && !ctx.player.isFriendly(n),
    );
  enemies.sort((a, b) => a.troops() - b.troops());
  if (enemies[0] !== undefined && ctx.attack.sendAttack(enemies[0], true)) {
    return;
  }
  ctx.attack.attackRandomTarget();
}
