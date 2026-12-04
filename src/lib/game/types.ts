export type Gender = "M" | "F" | "NB";

export type Castaway = {
  /** Slug, e.g. "parvati-shallow". */
  id: string;
  /** Display name. */
  name: string;
  /** Nicknames for autocomplete, e.g. "Boston Rob". */
  aliases: string[];
  gender: Gender;
  debutSeason: number;
  /** All seasons played, ascending. */
  seasons: number[];
  /** 1 = winner; best placement across all appearances. */
  bestFinish: number;
  /** Individual immunity wins, summed across appearances. */
  immunityWins: number;
  ageAtDebut: number;
};

export type ColumnKey =
  | "debutSeason"
  | "seasons"
  | "appearances"
  | "bestFinish"
  | "immunityWins"
  | "ageAtDebut"
  | "gender";

export type CellStatus = "match" | "close" | "miss";

/**
 * Whether the answer's number is higher or lower than the guess's.
 *
 * This is purely numeric. For best finish, "lower" means the answer placed
 * better; translating that into words is the UI's job, not the game logic's.
 */
export type Direction = "higher" | "lower";

export type CellResult = {
  status: CellStatus;
  /** Null for a match, and always null for non-numeric columns. */
  direction: Direction | null;
};

export type GuessResult = Record<ColumnKey, CellResult>;
