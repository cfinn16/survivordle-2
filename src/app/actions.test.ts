import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { compareGuess } from "@/lib/game/compareGuess";
import { LAUNCH_DATE, MAX_GUESSES } from "@/lib/game/constants";
import { getPuzzleNumber } from "@/lib/game/daily";
import type { Castaway } from "@/lib/game/types";
import { submitGuess, type SubmitGuessInput } from "./actions";

// Fixtures live here (not in data/) so these tests don't depend on the real
// data. vi.hoisted lets the vi.mock factories below, which are hoisted above
// the imports, refer to them.
const { answer, wrongGuess } = vi.hoisted(() => {
  const base: Castaway = {
    id: "fake-base",
    name: "Fake Base",
    aliases: [],
    gender: "F",
    debutSeason: 10,
    seasons: [10],
    bestFinish: 1,
    immunityWins: 3,
    ageAtDebut: 30,
  };
  return {
    answer: { ...base, id: "fake-answer", name: "Fake Answer" },
    wrongGuess: {
      ...base,
      id: "fake-wrong",
      name: "Fake Wrong",
      gender: "M",
      debutSeason: 12,
      seasons: [12],
    } satisfies Castaway,
  };
});

vi.mock("@/lib/data/castaways", () => ({
  findCastaway: (id: string) => [answer, wrongGuess].find((c) => c.id === id),
}));

const getAnswerForPuzzle = vi.hoisted(() => vi.fn(() => answer));
vi.mock("@/lib/data/answers.server", () => ({ getAnswerForPuzzle }));

let today: number;

beforeEach(() => {
  // Fix "now" so the current puzzle number is known and stable.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-20T17:00:00Z"));
  today = getPuzzleNumber(new Date(), LAUNCH_DATE);
  getAnswerForPuzzle.mockClear();
});

afterEach(() => {
  vi.useRealTimers();
});

function guess(overrides: Partial<SubmitGuessInput> = {}) {
  return submitGuess({
    puzzleNumber: today,
    guessId: wrongGuess.id,
    guessNumber: 1,
    ...overrides,
  });
}

describe("submitGuess", () => {
  it("returns hints for a wrong guess, without the answer", async () => {
    const response = await guess();

    expect(response).toEqual({
      kind: "ok",
      result: compareGuess(wrongGuess, answer),
      isCorrect: false,
      answer: null,
    });
    expect(getAnswerForPuzzle).toHaveBeenCalledWith(today);
  });

  it("never includes the answer's id or name in a mid-game response", async () => {
    const serialized = JSON.stringify(await guess());
    expect(serialized).not.toContain(answer.id);
    expect(serialized).not.toContain(answer.name);
  });

  it("reveals the answer on a correct guess", async () => {
    const response = await guess({ guessId: answer.id, guessNumber: 3 });

    expect(response).toMatchObject({ kind: "ok", isCorrect: true, answer });
  });

  it("reveals the answer after the last wrong guess, but not the one before", async () => {
    const secondToLast = await guess({ guessNumber: MAX_GUESSES - 1 });
    const last = await guess({ guessNumber: MAX_GUESSES });

    expect(secondToLast).toMatchObject({ isCorrect: false, answer: null });
    expect(last).toMatchObject({ isCorrect: false, answer });
  });

  it.each([
    { label: "yesterday's", offset: -1 },
    { label: "tomorrow's", offset: 1 },
  ])("rejects $label puzzle as stale", async ({ offset }) => {
    const response = await guess({ puzzleNumber: today + offset });

    expect(response).toEqual({
      kind: "stale-puzzle",
      currentPuzzleNumber: today,
    });
    expect(getAnswerForPuzzle).not.toHaveBeenCalled();
  });

  it("rejects an id that isn't a castaway", async () => {
    expect(await guess({ guessId: "fake-nobody" })).toEqual({
      kind: "unknown-castaway",
    });
  });

  // The client can send anything, so cast past the TypeScript types.
  it.each([
    { label: "guess number 0", input: { guessNumber: 0 } },
    {
      label: "a guess number past the max",
      input: { guessNumber: MAX_GUESSES + 1 },
    },
    { label: "a fractional guess number", input: { guessNumber: 1.5 } },
    { label: "puzzle number 0", input: { puzzleNumber: 0 } },
    { label: "an empty guess id", input: { guessId: "" } },
    { label: "a non-string guess id", input: { guessId: 42 } },
    { label: "an unknown field", input: { peek: true } },
  ])("rejects $label", async ({ input }) => {
    const response = await guess(input as Partial<SubmitGuessInput>);

    expect(response).toEqual({ kind: "invalid-input" });
    expect(getAnswerForPuzzle).not.toHaveBeenCalled();
  });

  it.each([null, "fake-wrong", []])(
    "rejects non-object input %j",
    async (input) => {
      expect(await submitGuess(input as unknown as SubmitGuessInput)).toEqual({
        kind: "invalid-input",
      });
    },
  );
});
