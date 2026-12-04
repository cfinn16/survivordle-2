import { describe, expect, it, vi } from "vitest";
import rawCastaways from "../../../data/castaways.json";
import rawSchedule from "../../../data/answer-schedule.json";
import {
  answerScheduleSchema,
  castawayListSchema,
  castawaySchema,
} from "./schema";

// `server-only` throws outside a React Server environment, which includes
// Vitest. Mocking it lets us test answers.server.ts directly.
vi.mock("server-only", () => ({}));

describe("data files", () => {
  it("castaways.json passes the schema", () => {
    const result = castawayListSchema.safeParse(rawCastaways);
    // Comparing issues (rather than `success`) prints them if this fails.
    expect(result.error?.issues ?? []).toEqual([]);
  });

  it("answer-schedule.json passes the schema", () => {
    const result = answerScheduleSchema.safeParse(rawSchedule);
    expect(result.error?.issues ?? []).toEqual([]);
  });

  it("every scheduled answer is a known castaway", () => {
    const knownIds = new Set(rawCastaways.map((c) => c.id));
    const unknownIds = rawSchedule.filter((id) => !knownIds.has(id));
    expect(unknownIds).toEqual([]);
  });
});

describe("getAnswerForPuzzle", () => {
  it("returns the scheduled castaway, wrapping past the end", async () => {
    const { getAnswerForPuzzle } = await import("./answers.server");
    expect(getAnswerForPuzzle(1).id).toBe(rawSchedule[0]);
    expect(getAnswerForPuzzle(rawSchedule.length + 1).id).toBe(rawSchedule[0]);
  });
});

describe("castawaySchema", () => {
  const valid = {
    id: "fake-valid",
    name: "Fake Valid",
    aliases: ["Valid Alias"],
    gender: "F",
    debutSeason: 10,
    seasons: [10, 20],
    bestFinish: 1,
    immunityWins: 0,
    ageAtDebut: 30,
  };

  it("accepts a valid castaway", () => {
    expect(castawaySchema.safeParse(valid).success).toBe(true);
  });

  /** The paths of every issue, so tests can check *why* parsing failed. */
  function issuePaths(input: unknown) {
    const result = castawaySchema.safeParse(input);
    return result.error?.issues.map((issue) => issue.path) ?? [];
  }

  // Each case asserts the field the error points at, so a case can't pass
  // by failing for some unrelated reason.
  it.each([
    {
      problem: "seasons out of order",
      change: { seasons: [20, 10] },
      path: ["seasons"],
    },
    {
      problem: "a repeated season",
      change: { seasons: [10, 10] },
      path: ["seasons"],
    },
    { problem: "no seasons", change: { seasons: [] }, path: ["seasons"] },
    {
      problem: "a non-positive season",
      change: { seasons: [0, 20], debutSeason: 0 },
      path: ["seasons", 0],
    },
    {
      problem: "debutSeason not matching seasons[0]",
      change: { debutSeason: 11 },
      path: ["debutSeason"],
    },
    {
      problem: "negative immunity wins",
      change: { immunityWins: -1 },
      path: ["immunityWins"],
    },
    {
      problem: "a best finish of 0",
      change: { bestFinish: 0 },
      path: ["bestFinish"],
    },
    {
      problem: "a fractional age",
      change: { ageAtDebut: 30.5 },
      path: ["ageAtDebut"],
    },
    { problem: "an unknown gender", change: { gender: "X" }, path: ["gender"] },
    { problem: "a non-slug id", change: { id: "Fake Valid" }, path: ["id"] },
    { problem: "an empty name", change: { name: "" }, path: ["name"] },
    {
      problem: "an empty alias",
      change: { aliases: [""] },
      path: ["aliases", 0],
    },
    { problem: "an unknown field", change: { nickname: "oops" }, path: [] },
  ])("rejects $problem", ({ change, path }) => {
    expect(issuePaths({ ...valid, ...change })).toContainEqual(path);
  });

  it("rejects a missing field", () => {
    const missingAge: Record<string, unknown> = { ...valid };
    delete missingAge.ageAtDebut;
    expect(issuePaths(missingAge)).toContainEqual(["ageAtDebut"]);
  });
});

describe("castawayListSchema", () => {
  const castaway = (id: string) => ({
    id,
    name: "Fake",
    aliases: [],
    gender: "M",
    debutSeason: 1,
    seasons: [1],
    bestFinish: 1,
    immunityWins: 0,
    ageAtDebut: 30,
  });

  it("rejects duplicate ids and points at the duplicate", () => {
    const result = castawayListSchema.safeParse([
      castaway("fake-a"),
      castaway("fake-b"),
      castaway("fake-a"),
    ]);
    expect(result.error?.issues).toMatchObject([
      { message: 'Duplicate castaway id "fake-a"', path: [2, "id"] },
    ]);
  });
});

describe("answerScheduleSchema", () => {
  it("allows repeated ids", () => {
    expect(answerScheduleSchema.safeParse(["fake-a", "fake-a"]).success).toBe(
      true,
    );
  });

  it.each([
    { problem: "an empty schedule", schedule: [] },
    { problem: "a non-slug id", schedule: ["Fake A"] },
  ])("rejects $problem", ({ schedule }) => {
    expect(answerScheduleSchema.safeParse(schedule).success).toBe(false);
  });
});
