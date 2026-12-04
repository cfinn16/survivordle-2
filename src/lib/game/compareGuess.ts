import { CLOSE_WITHIN } from "./constants";
import type { Castaway, CellResult, Direction, GuessResult } from "./types";

/**
 * Compares a guessed castaway against the answer and returns a hint for
 * every column. See the column rules table in CLAUDE.md.
 */
export function compareGuess(guess: Castaway, answer: Castaway): GuessResult {
  return {
    debutSeason: compareNumber(
      guess.debutSeason,
      answer.debutSeason,
      CLOSE_WITHIN.debutSeason,
    ),
    seasons: compareSeasons(guess.seasons, answer.seasons),
    appearances: compareNumber(guess.seasons.length, answer.seasons.length, 0),
    bestFinish: compareNumber(
      guess.bestFinish,
      answer.bestFinish,
      CLOSE_WITHIN.bestFinish,
    ),
    immunityWins: compareNumber(
      guess.immunityWins,
      answer.immunityWins,
      CLOSE_WITHIN.immunityWins,
    ),
    ageAtDebut: compareNumber(
      guess.ageAtDebut,
      answer.ageAtDebut,
      CLOSE_WITHIN.ageAtDebut,
    ),
    gender: {
      status: guess.gender === answer.gender ? "match" : "miss",
      direction: null,
    },
  };
}

/**
 * A guess is correct only if it is the same castaway. Comparing ids (not
 * stats) matters because two castaways could have identical stats.
 */
export function isCorrectGuess(guess: Castaway, answer: Castaway): boolean {
  return guess.id === answer.id;
}

/**
 * Equal values are a match. Otherwise the cell is "close" if the values are
 * within `closeWithin` of each other, or a "miss" if not, and both carry a
 * direction pointing toward the answer. A `closeWithin` of 0 means the column
 * has no close state.
 */
function compareNumber(
  guessValue: number,
  answerValue: number,
  closeWithin: number,
): CellResult {
  if (guessValue === answerValue) {
    return { status: "match", direction: null };
  }

  const direction: Direction = answerValue > guessValue ? "higher" : "lower";
  const isClose = Math.abs(answerValue - guessValue) <= closeWithin;

  return { status: isClose ? "close" : "miss", direction };
}

/**
 * The same set of seasons is a match, any shared season is close, and no
 * shared seasons is a miss. Order and duplicates are ignored.
 */
function compareSeasons(
  guessSeasons: readonly number[],
  answerSeasons: readonly number[],
): CellResult {
  const guessSet = new Set(guessSeasons);
  const answerSet = new Set(answerSeasons);

  const isSameSet =
    guessSet.size === answerSet.size &&
    [...guessSet].every((season) => answerSet.has(season));
  if (isSameSet) {
    return { status: "match", direction: null };
  }

  const sharesASeason = [...guessSet].some((season) => answerSet.has(season));
  return { status: sharesASeason ? "close" : "miss", direction: null };
}
