// Turns survivoR's tables (https://github.com/doehm/survivoR) into our
// Castaway list. Pure: no network or file access, so it's unit tested.
//
// This module is also run directly by Node (scripts/import-castaways.mts)
// using Node's built-in TypeScript support. That means: only `import type`
// from "@/..." paths (type imports are erased; runtime ones wouldn't
// resolve), and only erasable TypeScript syntax (no enums).

import { z } from "zod";
import type { Castaway, Gender } from "@/lib/game/types";

// --- survivoR input ----------------------------------------------------------
// Only the columns we use. z.object drops the rest, so upstream adding
// columns is harmless, while removing or retyping one we rely on fails loudly.

const castawayRowSchema = z.object({
  version: z.string(),
  season: z.number().int(),
  castaway_id: z.string(),
  full_name: z.string(),
  /** Short name as used on the show, e.g. "Boston Rob", "Ozzy". */
  castaway: z.string(),
  age: z.number().int().nullish(),
  /** 1 = Sole Survivor. Missing while a season is still airing. */
  place: z.number().int().nullish(),
});

const castawayDetailsRowSchema = z.object({
  castaway_id: z.string(),
  /**
   * The person's current name, e.g. "Amber Mariano" (not "Amber Brkich").
   * Missing on a few non-castaway rows (e.g. South Africa's captains), so
   * it's only required for castaways we actually import.
   */
  full_name: z.string().nullish(),
  gender: z.string().nullish(),
});

const challengeResultRowSchema = z.object({
  version: z.string(),
  season: z.number().int(),
  episode: z.number().int(),
  castaway_id: z.string(),
  castaway: z.string(),
  challenge_type: z.string().nullish(),
  outcome_type: z.string().nullish(),
  won_individual_immunity: z.number().nullish(),
});

export const survivorTablesSchema = z.object({
  castaways: z.array(castawayRowSchema),
  castawayDetails: z.array(castawayDetailsRowSchema),
  challengeResults: z.array(challengeResultRowSchema),
});

export type SurvivorTables = z.infer<typeof survivorTablesSchema>;
type CastawayRow = SurvivorTables["castaways"][number];

// --- Output ------------------------------------------------------------------

export type ImportReport = {
  /** Seasons left out because they're still airing (some places missing). */
  excludedSeasons: number[];
  /**
   * Rows where survivoR marks individual immunity as won, but the challenge
   * wasn't contested individually (e.g. a group earning immunity together in
   * a "Team / Individual" challenge). Not counted; listed for transparency.
   */
  uncountedImmunityWins: string[];
};

const GENDERS: Record<string, Gender> = {
  Male: "M",
  Female: "F",
  "Non-binary": "NB",
};

/**
 * Builds one Castaway per US castaway from survivoR's tables.
 *
 * - Only US seasons, and only seasons that have finished airing.
 * - name: the person's current name. Earlier names and their on-show short
 *   name become aliases when they add something ("Boston Rob", "Amber Brkich").
 * - bestFinish: lowest `place` across appearances, used as given.
 * - immunityWins: challenge rows with won_individual_immunity === 1 from
 *   challenges contested individually (outcome_type "Individual"), so the
 *   stat means "won immunity on their own".
 * - ageAtDebut: `age` in their first season.
 *
 * Throws on anything it can't fill in confidently, rather than guessing.
 */
export function transformSurvivoR(tables: SurvivorTables): {
  castaways: Castaway[];
  report: ImportReport;
} {
  const usRows = tables.castaways.filter((row) => row.version === "US");

  const excludedSeasons = unique(
    usRows.filter((row) => row.place == null).map((row) => row.season),
  ).sort((a, b) => a - b);
  const isIncluded = (season: number) => !excludedSeasons.includes(season);

  const rowsById = groupBy(
    usRows.filter((row) => isIncluded(row.season)),
    (row) => row.castaway_id,
  );
  const detailsById = new Map(
    tables.castawayDetails.map((details) => [details.castaway_id, details]),
  );

  const immunityRows = tables.challengeResults.filter(
    (row) =>
      row.version === "US" &&
      isIncluded(row.season) &&
      row.won_individual_immunity === 1,
  );
  const isSoloWin = (row: (typeof immunityRows)[number]) =>
    row.outcome_type === "Individual";

  const immunityWinsById = groupBy(
    immunityRows.filter(isSoloWin),
    (row) => row.castaway_id,
  );
  const uncountedImmunityWins = immunityRows
    .filter((row) => !isSoloWin(row))
    .map(
      (row) =>
        `S${row.season}E${row.episode} ${row.castaway}: ${row.challenge_type} / ${row.outcome_type}`,
    );

  const castaways = [...rowsById].map(([castawayId, rows]) => {
    const details = detailsById.get(castawayId);
    if (!details) {
      throw new Error(`No castaway_details row for ${castawayId}`);
    }
    return buildCastaway(
      castawayId,
      rows,
      details,
      immunityWinsById.get(castawayId)?.length ?? 0,
    );
  });

  assertUniqueIds(castaways);

  castaways.sort(
    (a, b) => a.debutSeason - b.debutSeason || a.name.localeCompare(b.name),
  );

  return { castaways, report: { excludedSeasons, uncountedImmunityWins } };
}

function buildCastaway(
  castawayId: string,
  unsortedRows: readonly CastawayRow[],
  details: SurvivorTables["castawayDetails"][number],
  immunityWins: number,
): Castaway {
  const rows = [...unsortedRows].sort((a, b) => a.season - b.season);
  const debut = rows[0];
  if (!debut) throw new Error(`No seasons for ${castawayId}`);

  const gender = details.gender ? GENDERS[details.gender] : undefined;
  if (!gender) {
    throw new Error(`Unknown gender "${details.gender}" for ${castawayId}`);
  }
  if (debut.age == null) {
    throw new Error(`No age for ${castawayId} in season ${debut.season}`);
  }

  const places = rows.map((row) => {
    if (row.place == null) {
      throw new Error(`No place for ${castawayId} in season ${row.season}`);
    }
    return row.place;
  });

  const name = cleanName(details.full_name ?? "");
  if (!name) throw new Error(`No full_name for ${castawayId}`);

  return {
    id: slugify(name),
    name,
    aliases: pickAliases(name, [
      ...rows.map((row) => row.full_name),
      ...rows.map((row) => row.castaway),
    ]),
    gender,
    debutSeason: debut.season,
    seasons: unique(rows.map((row) => row.season)),
    bestFinish: Math.min(...places),
    immunityWins,
    ageAtDebut: debut.age,
  };
}

/**
 * Keeps candidate names that add something for autocomplete. A candidate
 * already contained in the display name ("Parvati" in "Parvati Shallow") is
 * redundant, because search matches any word of the name.
 */
export function pickAliases(name: string, candidates: string[]): string[] {
  const lowerName = cleanName(name).toLowerCase();
  return unique(candidates.map(cleanName)).filter(
    (candidate) =>
      candidate !== "" && !lowerName.includes(candidate.toLowerCase()),
  );
}

/**
 * Collapses any run of whitespace to one plain space and trims. survivoR has
 * non-breaking spaces (U+00A0) in some names, e.g. "Yam Yam Arocho".
 */
export function cleanName(name: string): string {
  return name.replace(/\s+/g, " ").trim();
}

/** "Zoë O'Brien-Smith" -> "zoe-obrien-smith". */
export function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function assertUniqueIds(castaways: readonly Castaway[]) {
  const byId = groupBy(castaways, (castaway) => castaway.id);
  const collisions = [...byId]
    .filter(([, group]) => group.length > 1)
    .map(([id, group]) => `${id} (${group.map((c) => c.name).join(", ")})`);
  if (collisions.length > 0) {
    throw new Error(
      `Two castaways would share an id: ${collisions.join("; ")}. ` +
        "This needs a decision on how to tell them apart.",
    );
  }
}

function unique<T>(values: readonly T[]): T[] {
  return [...new Set(values)];
}

function groupBy<T>(values: readonly T[], key: (value: T) => string) {
  const groups = new Map<string, T[]>();
  for (const value of values) {
    const k = key(value);
    const group = groups.get(k);
    if (group) group.push(value);
    else groups.set(k, [value]);
  }
  return groups;
}
