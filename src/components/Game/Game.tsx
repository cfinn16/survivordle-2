"use client";

import { useState } from "react";
import { submitGuess, type SubmitGuessResponse } from "@/app/actions";
import { GuessInput } from "@/components/GuessInput/GuessInput";
import {
  ResultsGrid,
  type GuessRow,
} from "@/components/ResultsGrid/ResultsGrid";
import { MAX_GUESSES } from "@/lib/game/constants";
import type { Castaway } from "@/lib/game/types";
import styles from "./Game.module.css";

type Props = {
  puzzleNumber: number;
  /** Every guessable castaway. Public data: the answer is not marked here. */
  castaways: readonly Castaway[];
};

const ERROR_MESSAGES: Record<
  Exclude<SubmitGuessResponse["kind"], "ok">,
  string
> = {
  "stale-puzzle": "A new puzzle is out. Refresh the page to play it.",
  "unknown-castaway": "That castaway couldn't be found. Try another guess.",
  "invalid-input": "Something went wrong with that guess. Try again.",
};

export function Game({ puzzleNumber, castaways }: Props) {
  const [guesses, setGuesses] = useState<GuessRow[]>([]);
  // The server sends the answer only once the game is over, so a non-null
  // answer means the game has ended.
  const [answer, setAnswer] = useState<Castaway | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lastGuess = guesses.at(-1);
  const hasWon = answer !== null && lastGuess?.castaway.id === answer.id;
  const isGameOver = answer !== null;
  const guessedIds = new Set(guesses.map((guess) => guess.castaway.id));

  async function handleGuess(castaway: Castaway) {
    setIsSubmitting(true);
    setError(null);
    try {
      const response = await submitGuess({
        puzzleNumber,
        guessId: castaway.id,
        guessNumber: guesses.length + 1,
      });

      if (response.kind === "ok") {
        setGuesses((previous) => [
          ...previous,
          { castaway, result: response.result },
        ]);
        setAnswer(response.answer);
      } else {
        setError(ERROR_MESSAGES[response.kind]);
      }
    } catch {
      // Network failure or an unexpected server error.
      setError(
        "Couldn't reach the server. Check your connection and try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className={styles.game} aria-labelledby="puzzle-heading">
      <h2 id="puzzle-heading" className={styles.heading}>
        Puzzle #{puzzleNumber}
      </h2>

      {isGameOver ? (
        <p className={styles.outcome} role="status">
          {hasWon
            ? `You got it in ${guesses.length}/${MAX_GUESSES}! `
            : "Out of guesses. "}
          The answer was <strong>{answer.name}</strong>.
        </p>
      ) : (
        <>
          <p className={styles.counter}>
            Guess {guesses.length + 1} of {MAX_GUESSES}
          </p>
          <GuessInput
            castaways={castaways}
            excludeIds={guessedIds}
            disabled={isSubmitting}
            onSelect={handleGuess}
          />
        </>
      )}

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <ResultsGrid guesses={guesses} />
    </section>
  );
}
