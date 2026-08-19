import {
  Difficulty,
  GameMapSize,
  GameMapType,
} from "../src/core/game/Game";

export const BOT = "challenger";
export const DIFFICULTY = Difficulty.Hard;
export const TICKS = 9000;
export const SNAPSHOT_EVERY = 200;

export type Scenario = {
  seed: string;
  map: GameMapType;
  size: GameMapSize;
  nations: number | "default";
  bots: number;
};

/** Mix of compact/normal maps, nation counts, and tribe-bot pressure. */
export const SCENARIOS: Scenario[] = [
  {
    seed: "iceland-c4",
    map: GameMapType.Iceland,
    size: GameMapSize.Compact,
    nations: 4,
    bots: 25,
  },
  {
    seed: "iceland-a",
    map: GameMapType.Iceland,
    size: GameMapSize.Compact,
    nations: 4,
    bots: 25,
  },
  {
    seed: "iceland-b",
    map: GameMapType.Iceland,
    size: GameMapSize.Compact,
    nations: 4,
    bots: 25,
  },
  {
    seed: "hawaii-n5",
    map: GameMapType.Hawaii,
    size: GameMapSize.Normal,
    nations: 5,
    bots: 30,
  },
  {
    seed: "faroe-n4",
    map: GameMapType.FaroeIslands,
    size: GameMapSize.Normal,
    nations: 4,
    bots: 30,
  },
  {
    seed: "japan-c6",
    map: GameMapType.Japan,
    size: GameMapSize.Compact,
    nations: 6,
    bots: 35,
  },
  {
    seed: "britannia-n6",
    map: GameMapType.Britannia,
    size: GameMapSize.Normal,
    nations: 6,
    bots: 45,
  },
  {
    seed: "africa-c6",
    map: GameMapType.Africa,
    size: GameMapSize.Compact,
    nations: 6,
    bots: 35,
  },
  {
    seed: "europe-n8",
    map: GameMapType.Europe,
    size: GameMapSize.Normal,
    nations: 8,
    bots: 50,
  },
];
