import type { Castaway } from "./types";

/** The only fields search needs, so callers can pass slimmer objects. */
export type SearchableCastaway = Pick<Castaway, "id" | "name" | "aliases">;

export type SearchOptions = {
  /** Ids to leave out, e.g. castaways already guessed. */
  excludeIds?: ReadonlySet<string>;
  /** Maximum number of results. Defaults to 10. */
  limit?: number;
};

/**
 * Ranking tiers, best first. Within a tier, results are sorted by name.
 *   0. The name starts with the query ("parv" -> "Parvati Shallow")
 *   1. A word in the name starts with it ("shal" -> "Parvati Shallow")
 *   2. An alias, or a word in one, starts with it ("boston" -> "Boston Rob")
 *   3. The name contains it anywhere ("vati" -> "Parvati Shallow")
 */
const Tier = {
  NameStart: 0,
  NameWordStart: 1,
  AliasStart: 2,
  NameContains: 3,
} as const;
type Tier = (typeof Tier)[keyof typeof Tier];

/**
 * Finds castaways matching an autocomplete query. Matching ignores case,
 * accents, and punctuation, so "jtia" finds "J'Tia" and "jean robert" finds
 * "Jean-Robert".
 */
export function searchCastaways<T extends SearchableCastaway>(
  query: string,
  castaways: readonly T[],
  { excludeIds = new Set(), limit = 10 }: SearchOptions = {},
): T[] {
  const normalizedQuery = normalize(query);
  if (normalizedQuery === "" || limit <= 0) {
    return [];
  }

  const ranked: { castaway: T; tier: Tier }[] = [];
  for (const castaway of castaways) {
    if (excludeIds.has(castaway.id)) continue;

    const tier = rank(castaway, normalizedQuery);
    if (tier !== null) ranked.push({ castaway, tier });
  }

  return ranked
    .sort(
      (a, b) =>
        a.tier - b.tier || a.castaway.name.localeCompare(b.castaway.name),
    )
    .slice(0, limit)
    .map(({ castaway }) => castaway);
}

function rank(castaway: SearchableCastaway, query: string): Tier | null {
  const name = normalize(castaway.name);

  if (name.startsWith(query)) return Tier.NameStart;
  if (startsAnyWord(name, query)) return Tier.NameWordStart;
  if (
    castaway.aliases.some((alias) => startsAnyWord(normalize(alias), query))
  ) {
    return Tier.AliasStart;
  }
  if (name.includes(query)) return Tier.NameContains;
  return null;
}

/** True if the text, or any word after the first, starts with the query. */
function startsAnyWord(text: string, query: string): boolean {
  return text.startsWith(query) || text.includes(` ${query}`);
}

/**
 * Lowercases, strips accents and apostrophes, and turns any other
 * punctuation into a single space: "  Jean-Robert  O’Neil " -> "jean robert oneil".
 */
function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^\p{Letter}\p{Number}]+/gu, " ")
    .trim();
}
