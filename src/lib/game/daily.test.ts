import { describe, expect, it } from "vitest";
import { getAnswerId, getPuzzleDate, getPuzzleNumber } from "./daily";

// New York is UTC-5 in standard time (EST) and UTC-4 in daylight time (EDT),
// so local midnight is 05:00Z in winter and 04:00Z in summer.
// In 2026, DST starts on March 8 and ends on November 1.

describe("getPuzzleDate", () => {
  it.each([
    {
      now: "2026-01-15T04:59:59Z",
      expected: "2026-01-14",
      label: "1s before midnight EST",
    },
    {
      now: "2026-01-15T05:00:00Z",
      expected: "2026-01-15",
      label: "midnight EST",
    },
    {
      now: "2026-07-15T03:59:59Z",
      expected: "2026-07-14",
      label: "1s before midnight EDT",
    },
    {
      now: "2026-07-15T04:00:00Z",
      expected: "2026-07-15",
      label: "midnight EDT",
    },
  ])("$label ($now) is $expected", ({ now, expected }) => {
    expect(getPuzzleDate(new Date(now))).toBe(expected);
  });

  it("uses New York's date, not UTC's, late in the evening", () => {
    // 11pm on Jan 14 in New York is already Jan 15 in UTC.
    expect(getPuzzleDate(new Date("2026-01-15T04:00:00Z"))).toBe("2026-01-14");
  });
});

describe("getPuzzleNumber", () => {
  it("is 1 on launch day and 2 the day after", () => {
    const launch = "2026-01-01";
    expect(getPuzzleNumber(new Date("2026-01-01T05:00:00Z"), launch)).toBe(1);
    expect(getPuzzleNumber(new Date("2026-01-02T04:59:59Z"), launch)).toBe(1);
    expect(getPuzzleNumber(new Date("2026-01-02T05:00:00Z"), launch)).toBe(2);
  });

  it("advances by exactly one across the spring-forward day (23 hours long)", () => {
    const launch = "2026-03-07";
    // Mar 8 starts at 05:00Z (EST); Mar 9 starts at 04:00Z (EDT).
    expect(getPuzzleNumber(new Date("2026-03-08T05:00:00Z"), launch)).toBe(2);
    expect(getPuzzleNumber(new Date("2026-03-09T03:59:59Z"), launch)).toBe(2);
    expect(getPuzzleNumber(new Date("2026-03-09T04:00:00Z"), launch)).toBe(3);
  });

  it("advances by exactly one across the fall-back day (25 hours long)", () => {
    const launch = "2026-10-31";
    // Nov 1 starts at 04:00Z (EDT); Nov 2 starts at 05:00Z (EST).
    expect(getPuzzleNumber(new Date("2026-11-01T04:00:00Z"), launch)).toBe(2);
    expect(getPuzzleNumber(new Date("2026-11-02T04:59:59Z"), launch)).toBe(2);
    expect(getPuzzleNumber(new Date("2026-11-02T05:00:00Z"), launch)).toBe(3);
  });

  it("counts leap days and year boundaries", () => {
    expect(
      getPuzzleNumber(new Date("2028-03-01T17:00:00Z"), "2028-02-28"),
    ).toBe(3);
    expect(
      getPuzzleNumber(new Date("2027-01-01T17:00:00Z"), "2026-12-31"),
    ).toBe(2);
  });

  it("throws before the launch date, including late on the evening before", () => {
    // 11:59:59pm on Dec 31 in New York, although it's already Jan 1 in UTC.
    expect(() =>
      getPuzzleNumber(new Date("2026-01-01T04:59:59Z"), "2026-01-01"),
    ).toThrow(/before the launch date/);
  });

  it.each(["2026-1-01", "January 1, 2026", "2026-02-30"])(
    "throws on an invalid launch date (%s)",
    (launchDate) => {
      expect(() =>
        getPuzzleNumber(new Date("2026-03-01T17:00:00Z"), launchDate),
      ).toThrow();
    },
  );
});

describe("getAnswerId", () => {
  const schedule = ["fake-a", "fake-b", "fake-c"];

  it("maps puzzle 1 to the first entry and so on", () => {
    expect(getAnswerId(1, schedule)).toBe("fake-a");
    expect(getAnswerId(2, schedule)).toBe("fake-b");
    expect(getAnswerId(3, schedule)).toBe("fake-c");
  });

  it("wraps around when the schedule runs out", () => {
    expect(getAnswerId(4, schedule)).toBe("fake-a");
    expect(getAnswerId(8, schedule)).toBe("fake-b");
  });

  it.each([0, -1, 1.5, Number.NaN])("throws on puzzle number %s", (n) => {
    expect(() => getAnswerId(n, schedule)).toThrow(/Invalid puzzle number/);
  });

  it("throws on an empty schedule", () => {
    expect(() => getAnswerId(1, [])).toThrow(/empty/);
  });
});
