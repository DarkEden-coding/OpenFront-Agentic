import type { BotBrain } from "../../execution";
import { tick as alliance } from "./alliance";
import { tick as attack } from "./attack";
import { tick as build } from "./build";
import { tick as expand } from "./expand";
import { tick as navy } from "./navy";
import { tick as nuke } from "./nuke";

const brain: BotBrain = {
  name: "challenger",
  attackRate: [24, 36],
  triggerRatio: 0.32,
  reserveRatio: 0.12,
  expandRatio: 0.25,
  attack,
  expand,
  alliance,
  build,
  navy,
  nuke,
};
export default brain;
