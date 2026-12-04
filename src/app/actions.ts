"use server";

import { z } from "zod";
import { getAnswerForPuzzle } from "@/lib/data/answers.server";
import { findCastaway } from "@/lib/data/castaways";
import { compareGuess, isCorrectGuess } from "@/lib/game/compareGuess";
import { LAUNCH_DATE, MAX_GUESSES } from "@/lib/game/constants";
import { getPuzzleNumber } from "@/lib/game/daily";
import type { Castaway, GuessResult } from "@/lib/game/types";

const submitGuessInputSchema = z.strictObject({
  puzzleNumber: z.number().int().positive(),
  guessId: z.string().min(1).max(100),
  /** 1-based: which of the player's guesses this is. */
  guessNumber: z.number().int().min(1).max(MAX_GUESSES),
});

export type SubmitGuessInput = z.infer<typeof submitGuessInputSchema>;

export type SubmitGuessResponse =
  | {
      kind: "ok";
      result: GuessResult;
      isCorrect: boolean;
      /** Null until the game is over (a correct guess or the last guess). */
      answer: Castaway | null;
    }
  /** The client is playing a puzzle that is no longer today's. */
  | { kind: "stale-puzzle"; currentPuzzleNumber: number }
  | { kind: "unknown-castaway" }
  | { kind: "invalid-input" };

/**
 * Checks a guess against today's answer and returns only the per-column
 * hints. The answer itself is returned only once the game is over.
 *
 * Limitation: without accounts the server is stateless, so it has to trust
 * the client's `guessNumber`. A player who fakes "guess 8" can see the answer
 * early. What this does guarantee is that the answer never appears in the JS
 * bundle, the page HTML, or any response during normal play.
 */
export async function submitGuess(
  input: SubmitGuessInput,
): Promise<SubmitGuessResponse> {
  // The input comes from the client, so the TypeScript type proves nothing.
  const parsed = submitGuessInputSchema.safeParse(input);
  if (!parsed.success) {
    return { kind: "invalid-input" };
  }
  const { puzzleNumber, guessId, guessNumber } = parsed.data;

  // Reject guesses for any puzzle but today's, e.g. from a tab left open past
  // midnight. Otherwise the answer would change mid-game.
  const currentPuzzleNumber = getPuzzleNumber(new Date(), LAUNCH_DATE);
  if (puzzleNumber !== currentPuzzleNumber) {
    return { kind: "stale-puzzle", currentPuzzleNumber };
  }

  const guess = findCastaway(guessId);
  if (!guess) {
    return { kind: "unknown-castaway" };
  }

  const answer = getAnswerForPuzzle(puzzleNumber);
  const isCorrect = isCorrectGuess(guess, answer);
  const isGameOver = isCorrect || guessNumber === MAX_GUESSES;

  return {
    kind: "ok",
    result: compareGuess(guess, answer),
    isCorrect,
    answer: isGameOver ? answer : null,
  };
}
