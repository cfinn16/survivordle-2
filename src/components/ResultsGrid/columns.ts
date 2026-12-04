import type { Castaway, ColumnKey, Direction, Gender } from "@/lib/game/types";

export type Column = {
  key: ColumnKey;
  label: string;
  /** The guessed castaway's value, as shown in the cell. */
  format: (castaway: Castaway) => string;
};

const GENDER_LABELS: Record<Gender, string> = {
  M: "Male",
  F: "Female",
  NB: "Non-binary",
};

/** Columns in display order. */
export const COLUMNS: readonly Column[] = [
  { key: "debutSeason", label: "Debut", format: (c) => String(c.debutSeason) },
  { key: "seasons", label: "Seasons", format: (c) => c.seasons.join(", ") },
  {
    key: "appearances",
    label: "Apps",
    format: (c) => String(c.seasons.length),
  },
  {
    key: "bestFinish",
    label: "Best finish",
    format: (c) => formatPlacement(c.bestFinish),
  },
  {
    key: "immunityWins",
    label: "Immunity wins",
    format: (c) => String(c.immunityWins),
  },
  { key: "ageAtDebut", label: "Age", format: (c) => String(c.ageAtDebut) },
  { key: "gender", label: "Gender", format: (c) => GENDER_LABELS[c.gender] },
];

export type DirectionHint = {
  arrow: "↑" | "↓";
  /** Short text shown next to the arrow, where the arrow alone is ambiguous. */
  visibleText: string | null;
  /** Full description for screen readers. */
  screenReaderText: string;
};

/**
 * Turns the game logic's numeric direction into what the cell shows.
 *
 * For most columns the arrow points toward the answer's value. Best finish is
 * the exception: a lower number is a better placement, so a raw "↓" would be
 * confusing. Instead it reads "↑ better" when the answer placed better (a
 * lower number) and "↓ worse" when it placed worse.
 */
export function describeDirection(
  column: ColumnKey,
  direction: Direction | null,
): DirectionHint | null {
  if (direction === null) return null;

  if (column === "bestFinish") {
    return direction === "lower"
      ? {
          arrow: "↑",
          visibleText: "better",
          screenReaderText: "the answer finished better",
        }
      : {
          arrow: "↓",
          visibleText: "worse",
          screenReaderText: "the answer finished worse",
        };
  }

  return direction === "higher"
    ? {
        arrow: "↑",
        visibleText: null,
        screenReaderText: "the answer is higher",
      }
    : {
        arrow: "↓",
        visibleText: null,
        screenReaderText: "the answer is lower",
      };
}

const ordinalRules = new Intl.PluralRules("en-US", { type: "ordinal" });
const ORDINAL_SUFFIXES: Record<Intl.LDMLPluralRule, string> = {
  zero: "th",
  one: "st",
  two: "nd",
  few: "rd",
  many: "th",
  other: "th",
};

/** 1 -> "Winner", 2 -> "2nd", 11 -> "11th", 23 -> "23rd". */
export function formatPlacement(placement: number): string {
  if (placement === 1) return "Winner";
  return `${placement}${ORDINAL_SUFFIXES[ordinalRules.select(placement)]}`;
}
