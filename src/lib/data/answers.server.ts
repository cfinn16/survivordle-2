// The answer schedule must never reach the client. This import makes any
// client-side import of this module a build error.
import "server-only";

import rawSchedule from "../../../data/answer-schedule.json";
import { getAnswerId } from "@/lib/game/daily";
import type { Castaway } from "@/lib/game/types";
import { findCastaway } from "./castaways";
import { answerScheduleSchema } from "./schema";

const answerSchedule = answerScheduleSchema.parse(rawSchedule);

// Fail at load time (and so at build time) rather than on the day a bad id
// comes up.
const unknownIds = answerSchedule.filter((id) => !findCastaway(id));
if (unknownIds.length > 0) {
  throw new Error(
    `answer-schedule.json references unknown castaway ids: ${unknownIds.join(", ")}`,
  );
}

export function getAnswerForPuzzle(puzzleNumber: number): Castaway {
  const answerId = getAnswerId(puzzleNumber, answerSchedule);
  const answer = findCastaway(answerId);
  if (!answer) {
    // Unreachable: every schedule id was checked above.
    throw new Error(`Unknown answer id "${answerId}"`);
  }
  return answer;
}
