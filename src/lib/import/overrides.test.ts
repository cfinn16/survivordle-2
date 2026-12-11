import { describe, expect, it } from "vitest";
import type { Castaway } from "@/lib/game/types";
import { applyOverrides, overridesSchema, type Overrides } from "./overrides";

const fake: Castaway = {
  id: "fake-person",
  name: "Fake Person",
  aliases: ["Fakester"],
  gender: "F",
  debutSeason: 1,
  seasons: [1],
  bestFinish: 5,
  immunityWins: 0,
  ageAtDebut: 30,
};

const none: Overrides = { aliases: {}, corrections: {} };

describe("applyOverrides", () => {
  it("returns castaways unchanged when there are no overrides", () => {
    expect(applyOverrides([fake], none)).toEqual([fake]);
  });

  it("adds aliases without duplicating existing ones", () => {
    const [result] = applyOverrides([fake], {
      ...none,
      aliases: { "fake-person": ["Fakester", "The Fake"] },
    });
    expect(result?.aliases).toEqual(["Fakester", "The Fake"]);
  });

  it("applies corrections, leaving other fields alone", () => {
    const [result] = applyOverrides([fake], {
      ...none,
      corrections: {
        "fake-person": {
          fields: { immunityWins: 2, ageAtDebut: 31 },
          note: "Fake correction for a test",
          source: "https://example.com/fake",
        },
      },
    });
    expect(result).toEqual({ ...fake, immunityWins: 2, ageAtDebut: 31 });
  });

  it("throws on overrides for ids that don't exist", () => {
    expect(() =>
      applyOverrides([fake], { ...none, aliases: { "fake-gone": ["Ghost"] } }),
    ).toThrow(/unknown ids: fake-gone/);
  });
});

describe("overridesSchema", () => {
  const correction = (value: object) => ({
    aliases: {},
    corrections: { "fake-person": value },
  });

  it("accepts a correction with a note and a source", () => {
    const result = overridesSchema.safeParse(
      correction({
        fields: { bestFinish: 2 },
        note: "Fake note",
        source: "https://example.com/fake",
      }),
    );
    expect(result.success).toBe(true);
  });

  it.each([
    {
      problem: "no note",
      value: { fields: { bestFinish: 2 }, source: "https://example.com" },
    },
    {
      problem: "no source",
      value: { fields: { bestFinish: 2 }, note: "Fake" },
    },
    {
      problem: "a non-URL source",
      value: { fields: { bestFinish: 2 }, note: "Fake", source: "the wiki" },
    },
    {
      problem: "a field that can't be corrected",
      value: {
        fields: { seasons: [1, 2] },
        note: "Fake",
        source: "https://example.com",
      },
    },
    {
      problem: "a wrongly typed value",
      value: {
        fields: { bestFinish: "2nd" },
        note: "Fake",
        source: "https://example.com",
      },
    },
  ])("rejects a correction with $problem", ({ value }) => {
    expect(overridesSchema.safeParse(correction(value)).success).toBe(false);
  });
});
