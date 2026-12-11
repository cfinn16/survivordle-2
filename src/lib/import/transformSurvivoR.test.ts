import { describe, expect, it } from "vitest";
import {
  cleanName,
  pickAliases,
  slugify,
  survivorTablesSchema,
  transformSurvivoR,
  type SurvivorTables,
} from "./transformSurvivoR";

// Hand-written survivoR-shaped rows with fake people. Builders fill in
// defaults so each test only states what it's about.

type Tables = SurvivorTables;
type CastawayRow = Tables["castaways"][number];
type DetailsRow = Tables["castawayDetails"][number];
type ChallengeRow = Tables["challengeResults"][number];

function row(overrides: Partial<CastawayRow> = {}): CastawayRow {
  return {
    version: "US",
    season: 1,
    castaway_id: "US0001",
    full_name: "Fake Person",
    castaway: "Fake",
    age: 30,
    place: 5,
    ...overrides,
  };
}

function details(overrides: Partial<DetailsRow> = {}): DetailsRow {
  return {
    castaway_id: "US0001",
    full_name: "Fake Person",
    gender: "Female",
    ...overrides,
  };
}

function immunityWin(overrides: Partial<ChallengeRow> = {}): ChallengeRow {
  return {
    version: "US",
    season: 1,
    episode: 8,
    castaway_id: "US0001",
    castaway: "Fake",
    challenge_type: "Immunity",
    outcome_type: "Individual",
    won_individual_immunity: 1,
    ...overrides,
  };
}

function tables(overrides: Partial<Tables> = {}): Tables {
  return {
    castaways: [row()],
    castawayDetails: [details()],
    challengeResults: [],
    ...overrides,
  };
}

describe("transformSurvivoR", () => {
  it("builds a castaway from a single appearance", () => {
    const { castaways } = transformSurvivoR(tables());
    expect(castaways).toEqual([
      {
        id: "fake-person",
        name: "Fake Person",
        aliases: [],
        gender: "F",
        debutSeason: 1,
        seasons: [1],
        bestFinish: 5,
        immunityWins: 0,
        ageAtDebut: 30,
      },
    ]);
  });

  it("combines a returnee's seasons, using the first for debut and age", () => {
    const { castaways } = transformSurvivoR(
      tables({
        // Deliberately out of order.
        castaways: [
          row({ season: 20, age: 40, place: 2 }),
          row({ season: 8, age: 28, place: 1 }),
          row({ season: 12, age: 32, place: 9 }),
        ],
      }),
    );
    expect(castaways[0]).toMatchObject({
      debutSeason: 8,
      seasons: [8, 12, 20],
      bestFinish: 1,
      ageAtDebut: 28,
    });
  });

  it("ignores appearances outside the US version", () => {
    const { castaways } = transformSurvivoR(
      tables({
        castaways: [
          row({ season: 5, place: 6 }),
          row({ version: "AU", season: 11, place: 1 }),
        ],
      }),
    );
    expect(castaways[0]).toMatchObject({ seasons: [5], bestFinish: 6 });
  });

  it("leaves out a season that's still airing, and reports it", () => {
    const { castaways, report } = transformSurvivoR(
      tables({
        castaways: [
          row({ season: 3, place: 4 }),
          // Season 9 has someone without a place yet, so all of it is out.
          row({ season: 9, place: 1 }),
          row({ season: 9, castaway_id: "US0002", place: null }),
        ],
        castawayDetails: [
          details(),
          details({ castaway_id: "US0002", full_name: "Other Fake" }),
        ],
        challengeResults: [immunityWin({ season: 9 })],
      }),
    );

    expect(report.excludedSeasons).toEqual([9]);
    expect(castaways).toHaveLength(1);
    expect(castaways[0]).toMatchObject({
      seasons: [3],
      bestFinish: 4,
      immunityWins: 0,
    });
  });

  it.each([
    ["Male", "M"],
    ["Female", "F"],
    ["Non-binary", "NB"],
  ])("maps gender %s to %s", (gender, expected) => {
    const { castaways } = transformSurvivoR(
      tables({ castawayDetails: [details({ gender })] }),
    );
    expect(castaways[0]?.gender).toBe(expected);
  });

  describe("immunity wins", () => {
    it("counts only individual immunity wins in included US seasons", () => {
      const { castaways } = transformSurvivoR(
        tables({
          castaways: [row({ season: 1 }), row({ season: 2 })],
          challengeResults: [
            immunityWin({ season: 1, episode: 8 }),
            immunityWin({ season: 1, episode: 9 }),
            immunityWin({ season: 2, episode: 10 }),
            immunityWin({ season: 2, episode: 11, won_individual_immunity: 0 }),
            immunityWin({ version: "AU", season: 2 }),
            immunityWin({ castaway_id: "US0099" }),
          ],
        }),
      );
      expect(castaways[0]?.immunityWins).toBe(3);
    });

    it("counts only challenges contested individually, reporting the rest", () => {
      const { castaways, report } = transformSurvivoR(
        tables({
          challengeResults: [
            immunityWin({ episode: 8 }),
            immunityWin({ episode: 9, challenge_type: "Immunity and Reward" }),
            // Immunity earned as part of a group: not counted.
            immunityWin({ episode: 6, outcome_type: "Team / Individual" }),
            immunityWin({ episode: 2, outcome_type: "Tribal / Individual" }),
          ],
        }),
      );
      expect(castaways[0]?.immunityWins).toBe(2);
      expect(report.uncountedImmunityWins).toEqual([
        "S1E6 Fake: Immunity / Team / Individual",
        "S1E2 Fake: Immunity / Tribal / Individual",
      ]);
    });
  });

  describe("names and aliases", () => {
    it("uses the current name, keeping earlier names and nicknames as aliases", () => {
      const { castaways } = transformSurvivoR(
        tables({
          castaways: [
            row({ season: 4, full_name: "Fakey Maiden", castaway: "Fakey" }),
            row({
              season: 8,
              full_name: "Fakey Married",
              castaway: "Boston Fakey",
            }),
          ],
          castawayDetails: [details({ full_name: "Fakey Married" })],
        }),
      );
      expect(castaways[0]).toMatchObject({
        id: "fakey-married",
        name: "Fakey Married",
        aliases: ["Fakey Maiden", "Boston Fakey"],
      });
    });

    it("normalizes non-breaking spaces in names", () => {
      const { castaways } = transformSurvivoR(
        tables({
          castaways: [
            row({ full_name: "Fake Fake Person", castaway: "Fake Fake" }),
          ],
          castawayDetails: [details({ full_name: "Fake Fake Person" })],
        }),
      );
      expect(castaways[0]).toMatchObject({
        id: "fake-fake-person",
        name: "Fake Fake Person",
        aliases: [],
      });
    });
  });

  it("sorts by debut season, then name", () => {
    const { castaways } = transformSurvivoR(
      tables({
        castaways: [
          row({ castaway_id: "A", season: 2 }),
          row({ castaway_id: "B", season: 1 }),
          row({ castaway_id: "C", season: 2 }),
        ],
        castawayDetails: [
          details({ castaway_id: "A", full_name: "Zed Fake" }),
          details({ castaway_id: "B", full_name: "Yan Fake" }),
          details({ castaway_id: "C", full_name: "Abe Fake" }),
        ],
      }),
    );
    expect(castaways.map((c) => c.name)).toEqual([
      "Yan Fake",
      "Abe Fake",
      "Zed Fake",
    ]);
  });

  describe("refuses to guess", () => {
    it.each([
      {
        problem: "no details row",
        input: { castawayDetails: [] },
        error: /No castaway_details/,
      },
      {
        problem: "no full name",
        input: { castawayDetails: [details({ full_name: null })] },
        error: /No full_name/,
      },
      {
        problem: "an unknown gender",
        input: { castawayDetails: [details({ gender: "Unknown" })] },
        error: /Unknown gender/,
      },
      {
        problem: "a missing gender",
        input: { castawayDetails: [details({ gender: null })] },
        error: /Unknown gender/,
      },
      {
        problem: "no age at debut",
        input: { castaways: [row({ age: null })] },
        error: /No age/,
      },
    ])("throws on $problem", ({ input, error }) => {
      expect(() => transformSurvivoR(tables(input))).toThrow(error);
    });

    it("throws when two people would get the same id", () => {
      const input = tables({
        castaways: [
          row({ castaway_id: "A" }),
          row({ castaway_id: "B", season: 2 }),
        ],
        castawayDetails: [
          details({ castaway_id: "A", full_name: "Fake Twin" }),
          details({ castaway_id: "B", full_name: "Fake Twin" }),
        ],
      });
      expect(() => transformSurvivoR(input)).toThrow(/share an id: fake-twin/);
    });
  });
});

describe("survivorTablesSchema", () => {
  it("ignores columns we don't use", () => {
    const parsed = survivorTablesSchema.parse({
      castaways: [{ ...row(), city: "Faketown" }],
      castawayDetails: [details()],
      challengeResults: [],
    });
    expect(parsed.castaways[0]).not.toHaveProperty("city");
  });

  it("rejects a row missing a column we rely on", () => {
    const withoutSeason: Record<string, unknown> = { ...row() };
    delete withoutSeason.season;
    const result = survivorTablesSchema.safeParse({
      castaways: [withoutSeason],
      castawayDetails: [],
      challengeResults: [],
    });
    expect(result.error?.issues.map((issue) => issue.path)).toContainEqual([
      "castaways",
      0,
      "season",
    ]);
  });
});

describe("slugify", () => {
  it.each([
    ["Fake Person", "fake-person"],
    ["Zoë Fakerson", "zoe-fakerson"],
    ["J'Fake O'Brien", "jfake-obrien"],
    ["J. Fake", "j-fake"],
    ["Fake Lewis-Dougherty", "fake-lewis-dougherty"],
    ["  Fake   Spaces ", "fake-spaces"],
  ])("%j -> %j", (name, expected) => {
    expect(slugify(name)).toBe(expected);
  });
});

describe("pickAliases", () => {
  it("drops candidates already contained in the name, case-insensitively", () => {
    expect(
      pickAliases("Fakey Married", [
        "Fakey",
        "fakey married",
        "Married",
        "Boston Fakey",
      ]),
    ).toEqual(["Boston Fakey"]);
  });

  it("dedupes and drops blanks", () => {
    expect(
      pickAliases("Fake Person", ["Fakester", "Fakester", " ", ""]),
    ).toEqual(["Fakester"]);
  });
});

describe("cleanName", () => {
  it("collapses any whitespace, including non-breaking spaces, and trims", () => {
    expect(cleanName(" Fake  Person\t")).toBe("Fake Person");
  });
});
