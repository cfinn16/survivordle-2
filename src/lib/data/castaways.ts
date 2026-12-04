import rawCastaways from "../../../data/castaways.json";
import type { Castaway } from "@/lib/game/types";
import { castawayListSchema } from "./schema";

/**
 * Every guessable castaway, validated when this module is first imported.
 * The page imports it during `next build`, so invalid data fails the build.
 */
export const castaways: readonly Castaway[] =
  castawayListSchema.parse(rawCastaways);

const castawaysById = new Map(castaways.map((c) => [c.id, c]));

export function findCastaway(id: string): Castaway | undefined {
  return castawaysById.get(id);
}
