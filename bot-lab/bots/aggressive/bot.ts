import type { BotBrain } from "../../execution";
import { tick as attack } from "./attack";
import { tick as expand } from "./expand";
import { tick as alliance } from "./alliance";

const brain: BotBrain = {
  name: "aggressive",
  attack,
  expand,
  alliance,
};
export default brain;
