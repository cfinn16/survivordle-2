import { describe, expect, it } from "vitest";
import { compareGuess, isCorrectGuess } from "./compareGuess";
import type { Castaway, CellResult } from "./types";

/**
 * Builds a fake castaway. Tests override only the field they care about, so
 * the fixture doesn't need to be internally consistent (e.g. debutSeason
 * matching seasons[0]); that's the data schema's job, not compareGuess's.
 */
function castaway(overrides: Partial<Castaway> = {}): Castaway {
  return {
    id: "fake-base",
    name: "Fake Base",
    aliases: [],
    gender: "F",
    debutSeason: 10,
    seasons: [10],
    bestFinish: 5,
    immunityWins: 2,
    ageAtDebut: 30,
    ...overrides,
  };
}

const match: CellResult = { status: "match", direction: null };

describe("compareGuess", () => {
  describe("debut season (close within 3)", () => {
    it.each([
      { guess: 10, answer: 10, expected: match },
      {
        guess: 10,
        answer: 11,
        expected: { status: "close", direction: "higher" },
      },
      {
        guess: 10,
        answer: 13,
        expected: { status: "close", direction: "higher" },
      },
      {
        guess: 13,
        answer: 10,
        expected: { status: "close", direction: "lower" },
      },
      {
        guess: 10,
        answer: 14,
        expected: { status: "miss", direction: "higher" },
      },
      {
        guess: 14,
        answer: 10,
        expected: { status: "miss", direction: "lower" },
      },
    ])("guess $guess vs answer $answer", ({ guess, answer, expected }) => {
      const result = compareGuess(
        castaway({ debutSeason: guess }),
        castaway({ debutSeason: answer }),
      );
      expect(result.debutSeason).toEqual(expected);
    });
  });

  describe("best finish (close within 2)", () => {
    it.each([
      { guess: 3, answer: 3, expected: match },
      {
        guess: 3,
        answer: 1,
        expected: { status: "close", direction: "lower" },
      },
      {
        guess: 1,
        answer: 3,
        expected: { status: "close", direction: "higher" },
      },
      { guess: 4, answer: 1, expected: { status: "miss", direction: "lower" } },
      {
        guess: 1,
        answer: 4,
        expected: { status: "miss", direction: "higher" },
      },
    ])("guess $guess vs answer $answer", ({ guess, answer, expected }) => {
      const result = compareGuess(
        castaway({ bestFinish: guess }),
        castaway({ bestFinish: answer }),
      );
      expect(result.bestFinish).toEqual(expected);
    });

    it("reports direction numerically: a winning answer is 'lower' than 5th place", () => {
      const result = compareGuess(
        castaway({ bestFinish: 5 }),
        castaway({ bestFinish: 1 }),
      );
      expect(result.bestFinish.direction).toBe("lower");
    });
  });

  describe("immunity wins (close within 1)", () => {
    it.each([
      { guess: 2, answer: 2, expected: match },
      {
        guess: 2,
        answer: 3,
        expected: { status: "close", direction: "higher" },
      },
      {
        guess: 2,
        answer: 1,
        expected: { status: "close", direction: "lower" },
      },
      {
        guess: 2,
        answer: 4,
        expected: { status: "miss", direction: "higher" },
      },
      { guess: 2, answer: 0, expected: { status: "miss", direction: "lower" } },
    ])("guess $guess vs answer $answer", ({ guess, answer, expected }) => {
      const result = compareGuess(
        castaway({ immunityWins: guess }),
        castaway({ immunityWins: answer }),
      );
      expect(result.immunityWins).toEqual(expected);
    });
  });

  describe("age at debut (close within 3)", () => {
    it.each([
      { guess: 30, answer: 30, expected: match },
      {
        guess: 30,
        answer: 33,
        expected: { status: "close", direction: "higher" },
      },
      {
        guess: 33,
        answer: 30,
        expected: { status: "close", direction: "lower" },
      },
      {
        guess: 30,
        answer: 34,
        expected: { status: "miss", direction: "higher" },
      },
      {
        guess: 34,
        answer: 30,
        expected: { status: "miss", direction: "lower" },
      },
    ])("guess $guess vs answer $answer", ({ guess, answer, expected }) => {
      const result = compareGuess(
        castaway({ ageAtDebut: guess }),
        castaway({ ageAtDebut: answer }),
      );
      expect(result.ageAtDebut).toEqual(expected);
    });
  });

  describe("appearances (no close state)", () => {
    it("matches when the number of seasons is equal, even if the seasons differ", () => {
      const result = compareGuess(
        castaway({ seasons: [1, 2] }),
        castaway({ seasons: [30, 40] }),
      );
      expect(result.appearances).toEqual(match);
    });

    it.each([
      { guess: [1], answer: [1, 2], direction: "higher" },
      { guess: [1, 2], answer: [1], direction: "lower" },
    ])(
      "is a miss, never close, even when off by one ($guess vs $answer)",
      ({ guess, answer, direction }) => {
        const result = compareGuess(
          castaway({ seasons: guess }),
          castaway({ seasons: answer }),
        );
        expect(result.appearances).toEqual({ status: "miss", direction });
      },
    );
  });

  describe("seasons played", () => {
    it.each([
      {
        name: "identical seasons",
        guess: [1, 5],
        answer: [1, 5],
        status: "match",
      },
      {
        name: "same set in a different order",
        guess: [5, 1],
        answer: [1, 5],
        status: "match",
      },
      {
        name: "overlap with different lengths",
        guess: [5],
        answer: [1, 5, 9],
        status: "close",
      },
      {
        name: "returning player vs one-timer sharing a season",
        guess: [10, 20],
        answer: [10],
        status: "close",
      },
      { name: "no shared seasons", guess: [2], answer: [1, 5], status: "miss" },
    ])("$name is $status", ({ guess, answer, status }) => {
      const result = compareGuess(
        castaway({ seasons: guess }),
        castaway({ seasons: answer }),
      );
      expect(result.seasons).toEqual({ status, direction: null });
    });
  });

  describe("gender", () => {
    it("matches when equal", () => {
      const result = compareGuess(
        castaway({ gender: "NB" }),
        castaway({ gender: "NB" }),
      );
      expect(result.gender).toEqual(match);
    });

    it("is a miss with no direction when different", () => {
      const result = compareGuess(
        castaway({ gender: "M" }),
        castaway({ gender: "F" }),
      );
      expect(result.gender).toEqual({ status: "miss", direction: null });
    });
  });

  describe("whole guess", () => {
    it("guessing the answer itself matches every column", () => {
      const answer = castaway({ seasons: [10, 20], immunityWins: 4 });
      expect(compareGuess(answer, answer)).toEqual({
        debutSeason: match,
        seasons: match,
        appearances: match,
        bestFinish: match,
        immunityWins: match,
        ageAtDebut: match,
        gender: match,
      });
    });

    it("returns a hint for every column on a mixed guess", () => {
      const guess = castaway({
        gender: "M",
        debutSeason: 8,
        seasons: [8, 20],
        bestFinish: 4,
        immunityWins: 0,
        ageAtDebut: 45,
      });
      const answer = castaway({
        gender: "F",
        debutSeason: 10,
        seasons: [10, 20, 30],
        bestFinish: 1,
        immunityWins: 3,
        ageAtDebut: 25,
      });

      expect(compareGuess(guess, answer)).toEqual({
        debutSeason: { status: "close", direction: "higher" },
        seasons: { status: "close", direction: null },
        appearances: { status: "miss", direction: "higher" },
        bestFinish: { status: "miss", direction: "lower" },
        immunityWins: { status: "miss", direction: "higher" },
        ageAtDebut: { status: "miss", direction: "lower" },
        gender: { status: "miss", direction: null },
      });
    });
  });
});

describe("isCorrectGuess", () => {
  it("is true for the same castaway", () => {
    const answer = castaway({ id: "fake-answer" });
    expect(isCorrectGuess(answer, answer)).toBe(true);
  });

  it("is false for a different castaway with identical stats", () => {
    expect(
      isCorrectGuess(
        castaway({ id: "fake-twin-a" }),
        castaway({ id: "fake-twin-b" }),
      ),
    ).toBe(false);
  });
});
