import { describe, expect, it } from "vitest";
import { searchCastaways, type SearchableCastaway } from "./searchCastaways";

function c(name: string, aliases: string[] = []): SearchableCastaway {
  const id = `fake-${name.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  return { id, name, aliases };
}

const names = (results: SearchableCastaway[]) => results.map((r) => r.name);

describe("searchCastaways", () => {
  it("ranks name-start, then word-start, then alias, then contains", () => {
    const castaways = [
      c("Zed Rambershore"), // "amber" appears mid-name: tier 3 (contains)
      c("Quinn Amber"), // a later word starts with "amber": tier 1
      c("Ambrose Placeholder", ["Amber Fake"]), // alias starts: tier 2
      c("Amber Testcase"), // name starts: tier 0
    ];

    expect(names(searchCastaways("amber", castaways))).toEqual([
      "Amber Testcase",
      "Quinn Amber",
      "Ambrose Placeholder",
      "Zed Rambershore",
    ]);
  });

  it("sorts alphabetically within a tier", () => {
    const castaways = [c("Kim Zulu"), c("Kim Alpha"), c("Kim Mike")];
    expect(names(searchCastaways("kim", castaways))).toEqual([
      "Kim Alpha",
      "Kim Mike",
      "Kim Zulu",
    ]);
  });

  it("matches a word inside an alias", () => {
    const castaways = [c("Robert Fakename", ["Boston Rob"])];
    expect(names(searchCastaways("rob", castaways))).toEqual([
      "Robert Fakename",
    ]);
    expect(names(searchCastaways("boston", castaways))).toEqual([
      "Robert Fakename",
    ]);
  });

  it("doesn't match an alias by substring alone", () => {
    const castaways = [c("Robert Fakename", ["Boston Rob"])];
    expect(searchCastaways("ston", castaways)).toEqual([]);
  });

  it("ignores case, accents, and surrounding whitespace", () => {
    const castaways = [c("Zoë Fakerson")];
    expect(names(searchCastaways("  ZOE ", castaways))).toEqual([
      "Zoë Fakerson",
    ]);
    expect(names(searchCastaways("zoë", castaways))).toEqual(["Zoë Fakerson"]);
  });

  it("ignores apostrophes and treats hyphens as spaces", () => {
    const castaways = [c("J'Fake Testerson"), c("Jean-Fake Placeholder")];
    expect(names(searchCastaways("jfake", castaways))).toEqual([
      "J'Fake Testerson",
    ]);
    expect(names(searchCastaways("jean fake", castaways))).toEqual([
      "Jean-Fake Placeholder",
    ]);
    expect(names(searchCastaways("fake p", castaways))).toEqual([
      "Jean-Fake Placeholder",
    ]);
  });

  it("leaves out excluded ids", () => {
    const first = c("Kim Alpha");
    const castaways = [first, c("Kim Beta")];
    expect(
      names(
        searchCastaways("kim", castaways, { excludeIds: new Set([first.id]) }),
      ),
    ).toEqual(["Kim Beta"]);
  });

  it("respects the limit, keeping the best-ranked results", () => {
    const castaways = [c("Zed Kim"), c("Kim Beta"), c("Kim Alpha")];
    expect(names(searchCastaways("kim", castaways, { limit: 2 }))).toEqual([
      "Kim Alpha",
      "Kim Beta",
    ]);
    expect(searchCastaways("kim", castaways, { limit: 0 })).toEqual([]);
  });

  it("defaults to at most 10 results", () => {
    const castaways = Array.from({ length: 15 }, (_, i) =>
      c(`Kim Number${String.fromCharCode(97 + i)}`),
    );
    expect(searchCastaways("kim", castaways)).toHaveLength(10);
  });

  it.each(["", "   ", "'", "-"])(
    "returns nothing for a blank query (%j)",
    (query) => {
      expect(searchCastaways(query, [c("Kim Alpha")])).toEqual([]);
    },
  );

  it("returns nothing when nothing matches", () => {
    expect(searchCastaways("xyz", [c("Kim Alpha")])).toEqual([]);
  });
});
