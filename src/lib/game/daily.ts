import { PUZZLE_TIME_ZONE } from "./constants";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const puzzleDateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: PUZZLE_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * The calendar date ("YYYY-MM-DD") of the puzzle in effect at `now`, i.e.
 * today's date in New York. Uses Intl so daylight saving time is handled for
 * us, and the server's own time zone never matters.
 */
export function getPuzzleDate(now: Date): string {
  const parts = puzzleDateFormatter.formatToParts(now);
  const part = (type: "year" | "month" | "day") =>
    parts.find((p) => p.type === type)?.value;

  return `${part("year")}-${part("month")}-${part("day")}`;
}

/**
 * The puzzle number in effect at `now`. The launch date is puzzle #1, and the
 * number goes up by one at each midnight in New York.
 *
 * Throws if `now` is before the launch date: serving a wrong puzzle silently
 * would be worse than failing loudly.
 */
export function getPuzzleNumber(now: Date, launchDate: string): number {
  // Both dates are treated as UTC midnights, so the difference is always a
  // whole number of days. Daylight saving can't produce a 23- or 25-hour day.
  const daysSinceLaunch =
    (parseIsoDate(getPuzzleDate(now)) - parseIsoDate(launchDate)) / MS_PER_DAY;

  if (daysSinceLaunch < 0) {
    throw new Error(
      `No puzzle yet: ${now.toISOString()} is before the launch date ${launchDate}.`,
    );
  }

  return daysSinceLaunch + 1;
}

/**
 * The answer id for a puzzle number. Wraps around to the start of the
 * schedule once it runs out.
 */
export function getAnswerId(
  puzzleNumber: number,
  schedule: readonly string[],
): string {
  if (!Number.isInteger(puzzleNumber) || puzzleNumber < 1) {
    throw new Error(`Invalid puzzle number: ${puzzleNumber}`);
  }
  if (schedule.length === 0) {
    throw new Error("The answer schedule is empty.");
  }

  const answerId = schedule[(puzzleNumber - 1) % schedule.length];
  if (answerId === undefined) {
    // Unreachable given the checks above; satisfies noUncheckedIndexedAccess.
    throw new Error(`No answer scheduled for puzzle ${puzzleNumber}`);
  }
  return answerId;
}

/** Parses "YYYY-MM-DD" to milliseconds at UTC midnight on that date. */
function parseIsoDate(isoDate: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) {
    throw new Error(`Expected a YYYY-MM-DD date, got "${isoDate}"`);
  }

  const [year, month, day] = match.slice(1).map(Number) as [
    number,
    number,
    number,
  ];
  const ms = Date.UTC(year, month - 1, day);

  // Date.UTC silently rolls over impossible dates (Feb 30 -> Mar 2).
  if (new Date(ms).toISOString().slice(0, 10) !== isoDate) {
    throw new Error(`Not a real calendar date: "${isoDate}"`);
  }
  return ms;
}
