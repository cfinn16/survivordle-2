import { describe, expect, it } from "vitest";
import type { Castaway } from "@/lib/game/types";
import { COLUMNS, describeDirection, formatPlacement } from "./columns";

describe("describeDirection", () => {
  it("returns nothing when there's no direction", () => {
    expect(describeDirection("debutSeason", null)).toBeNull();
    expect(describeDirection("bestFinish", null)).toBeNull();
  });

  it("points toward the answer's value for ordinary numeric columns", () => {
    expect(describeDirection("ageAtDebut", "higher")).toEqual({
      arrow: "↑",
      visibleText: null,
      screenReaderText: "the answer is higher",
    });
    expect(describeDirection("ageAtDebut", "lower")).toEqual({
      arrow: "↓",
      visibleText: null,
      screenReaderText: "the answer is lower",
    });
  });

  it("shows '↑ better' for best finish when the answer's number is lower", () => {
    // e.g. guessed a 5th-place finisher, the answer won (1).
    expect(describeDirection("bestFinish", "lower")).toEqual({
      arrow: "↑",
      visibleText: "better",
      screenReaderText: "the answer finished better",
    });
  });

  it("shows '↓ worse' for best finish when the answer's number is higher", () => {
    expect(describeDirection("bestFinish", "higher")).toEqual({
      arrow: "↓",
      visibleText: "worse",
      screenReaderText: "the answer finished worse",
    });
  });
});

describe("formatPlacement", () => {
  it.each([
    [1, "Winner"],
    [2, "2nd"],
    [3, "3rd"],
    [4, "4th"],
    [11, "11th"],
    [12, "12th"],
    [13, "13th"],
    [21, "21st"],
    [22, "22nd"],
    [23, "23rd"],
  ])("formats %i as %s", (placement, expected) => {
    expect(formatPlacement(placement)).toBe(expected);
  });
});

describe("COLUMNS", () => {
  const castaway: Castaway = {
    id: "fake-format",
    name: "Fake Format",
    aliases: [],
    gender: "NB",
    debutSeason: 7,
    seasons: [7, 12],
    bestFinish: 2,
    immunityWins: 3,
    ageAtDebut: 31,
  };

  it("has one column per result key, in display order", () => {
    expect(COLUMNS.map((column) => column.key)).toEqual([
      "debutSeason",
      "seasons",
      "appearances",
      "bestFinish",
      "immunityWins",
      "ageAtDebut",
      "gender",
    ]);
  });

  it("formats each cell from the guessed castaway", () => {
    expect(COLUMNS.map((column) => column.format(castaway))).toEqual([
      "7",
      "7, 12",
      "2",
      "2nd",
      "3",
      "31",
      "Non-binary",
    ]);
  });
});
