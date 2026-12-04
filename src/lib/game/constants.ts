export const MAX_GUESSES = 8;

/**
 * How far apart two values can be and still count as "close" (yellow).
 * Columns not listed here have no close state.
 */
export const CLOSE_WITHIN = {
  debutSeason: 3,
  bestFinish: 2,
  immunityWins: 1,
  ageAtDebut: 3,
} as const;

/** The daily puzzle resets at midnight in this time zone. */
export const PUZZLE_TIME_ZONE = "America/New_York";

/**
 * Puzzle #1's date in PUZZLE_TIME_ZONE. Placeholder until a real launch date
 * is picked; it's in the past so the game works in development.
 */
export const LAUNCH_DATE = "2026-11-01";
