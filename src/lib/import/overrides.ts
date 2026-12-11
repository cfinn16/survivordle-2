// Hand-maintained adjustments applied on top of the survivoR import
// (data/overrides.json). Like transformSurvivoR.ts, this is run directly by
// Node, so: runtime imports only from packages, `import type` for "@/...".

import { z } from "zod";
import type { Castaway } from "@/lib/game/types";

/**
 * Fields that can be corrected by hand. Seasons aren't included: they also
 * drive debutSeason and appearances, so a wrong season list should be fixed
 * upstream instead.
 */
const correctableFieldsSchema = z.strictObject({
  name: z.string().min(1).optional(),
  gender: z.enum(["M", "F", "NB"]).optional(),
  bestFinish: z.number().int().positive().optional(),
  immunityWins: z.number().int().nonnegative().optional(),
  ageAtDebut: z.number().int().positive().optional(),
});

export const overridesSchema = z.strictObject({
  /** Extra autocomplete aliases, keyed by castaway id. */
  aliases: z.record(z.string(), z.array(z.string().min(1))),
  /**
   * Hand corrections to imported values, keyed by castaway id. Each must say
   * why and where the correct value comes from.
   */
  corrections: z.record(
    z.string(),
    z.strictObject({
      fields: correctableFieldsSchema,
      note: z.string().min(1),
      source: z.url(),
    }),
  ),
});

export type Overrides = z.infer<typeof overridesSchema>;

/**
 * Applies overrides to imported castaways. Throws if an override names an id
 * that no longer exists, so stale overrides can't silently pile up.
 */
export function applyOverrides(
  castaways: readonly Castaway[],
  overrides: Overrides,
): Castaway[] {
  const knownIds = new Set(castaways.map((castaway) => castaway.id));
  const unknownIds = [
    ...Object.keys(overrides.aliases),
    ...Object.keys(overrides.corrections),
  ].filter((id) => !knownIds.has(id));
  if (unknownIds.length > 0) {
    throw new Error(
      `data/overrides.json references unknown ids: ${unknownIds.join(", ")}`,
    );
  }

  return castaways.map((castaway) => {
    const extraAliases = overrides.aliases[castaway.id] ?? [];
    const correction = overrides.corrections[castaway.id];
    return {
      ...castaway,
      ...correction?.fields,
      aliases: [...new Set([...castaway.aliases, ...extraAliases])],
    };
  });
}
