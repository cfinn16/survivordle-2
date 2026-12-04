import { z } from "zod";
import type { Castaway } from "@/lib/game/types";

const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Must be a lowercase-hyphenated slug");

const positiveInt = z.number().int().positive();

/**
 * One castaway. `satisfies` makes TypeScript fail if the schema's output
 * stops matching the hand-written `Castaway` type, e.g. a field is added to
 * the type but not here. `strictObject` rejects unknown keys, which catches
 * typos and stray fields from the import script.
 */
export const castawaySchema = z
  .strictObject({
    id: slug,
    name: z.string().min(1),
    aliases: z.array(z.string().min(1)),
    gender: z.enum(["M", "F", "NB"]),
    debutSeason: positiveInt,
    seasons: z
      .array(positiveInt)
      .min(1)
      .refine(isStrictlyAscending, "Must be strictly ascending, no repeats"),
    bestFinish: positiveInt,
    immunityWins: z.number().int().nonnegative(),
    ageAtDebut: positiveInt,
  })
  .refine((castaway) => castaway.debutSeason === castaway.seasons[0], {
    message: "Must equal the first entry in seasons",
    path: ["debutSeason"],
  }) satisfies z.ZodType<Castaway>;

/** The full castaway list (`data/castaways.json`). Ids must be unique. */
export const castawayListSchema = z
  .array(castawaySchema)
  .superRefine((castaways, ctx) => {
    const seen = new Set<string>();
    castaways.forEach((castaway, index) => {
      if (seen.has(castaway.id)) {
        ctx.addIssue({
          code: "custom",
          message: `Duplicate castaway id "${castaway.id}"`,
          path: [index, "id"],
        });
      }
      seen.add(castaway.id);
    });
  });

/**
 * The daily answer schedule (`data/answer-schedule.json`): castaway ids in
 * puzzle order. Repeats are allowed, since a castaway may come back around.
 * Whether each id exists is checked where the schedule is loaded.
 */
export const answerScheduleSchema = z.array(slug).min(1);

function isStrictlyAscending(values: readonly number[]): boolean {
  return values.every((value, i) => i === 0 || value > values[i - 1]!);
}
