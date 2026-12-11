// Regenerates data/castaways.json from survivoR, plus data/overrides.json.
// Run by hand with `npm run import:castaways`; never part of the build.
//
// Runs on Node's built-in TypeScript support, hence the .ts import paths.

import { readFile, writeFile } from "node:fs/promises";
import { z } from "zod";
import {
  answerScheduleSchema,
  castawayListSchema,
} from "../src/lib/data/schema.ts";
import {
  applyOverrides,
  overridesSchema,
} from "../src/lib/import/overrides.ts";
import {
  survivorTablesSchema,
  transformSurvivoR,
} from "../src/lib/import/transformSurvivoR.ts";
import type { Castaway } from "../src/lib/game/types.ts";

/**
 * The survivoR commit to import from. Pinned so every run is reproducible;
 * bump it deliberately to pick up new data, and review the resulting diff.
 */
const SURVIVOR_COMMIT = "4e571ca302e0d97f3d9028d6f38febc544600757";
const SURVIVOR_JSON_URL = `https://raw.githubusercontent.com/doehm/survivoR/${SURVIVOR_COMMIT}/dev/json`;

const dataFile = (name: string) => new URL(`../data/${name}`, import.meta.url);

async function main() {
  console.log(`Downloading survivoR @ ${SURVIVOR_COMMIT.slice(0, 7)}…`);
  const tables = survivorTablesSchema.parse({
    castaways: await fetchTable("castaways"),
    castawayDetails: await fetchTable("castaway_details"),
    challengeResults: await fetchTable("challenge_results"),
  });

  const { castaways: imported, report } = transformSurvivoR(tables);
  const overrides = overridesSchema.parse(await readJson("overrides.json"));
  const castaways = castawayListSchema.parse(
    applyOverrides(imported, overrides),
  );

  // Compare with what's there now, before overwriting it.
  const previousIds = z
    .array(z.object({ id: z.string() }))
    .parse(await readJson("castaways.json"))
    .map((castaway) => castaway.id);
  const newIds = new Set(castaways.map((castaway) => castaway.id));
  const removedIds = previousIds.filter((id) => !newIds.has(id));
  const schedule = answerScheduleSchema.parse(
    await readJson("answer-schedule.json"),
  );
  const brokenScheduleIds = schedule.filter((id) => !newIds.has(id));

  await writeFile(
    dataFile("castaways.json"),
    JSON.stringify(castaways, null, 2) + "\n",
  );

  const seasons = castaways.flatMap((castaway) => castaway.seasons);
  printSection("Wrote data/castaways.json", [
    `${castaways.length} castaways, seasons ${Math.min(...seasons)}–${Math.max(...seasons)}`,
    `Excluded (still airing): ${report.excludedSeasons.join(", ") || "none"}`,
  ]);
  printSection(
    "WARNING: ids removed since the last import (renamed castaways?)",
    removedIds,
  );
  printSection(
    "WARNING: answer-schedule.json references ids that no longer exist. " +
      "The app won't build until the schedule is updated",
    brokenScheduleIds,
  );
  printSection(
    "Immunity wins not counted (immunity earned as part of a group)",
    report.uncountedImmunityWins,
  );
  printSection(
    "Suggested spot-checks against the Survivor Wiki",
    pickSpotChecks(castaways).map(
      (c) =>
        `${c.name}: seasons ${c.seasons.join(", ")}; best finish ${c.bestFinish}; ` +
        `${c.immunityWins} immunity wins; age ${c.ageAtDebut}; ${c.gender}\n` +
        `      https://survivor.fandom.com/wiki/${encodeURIComponent(c.name.replaceAll(" ", "_"))}`,
    ),
  );
}

async function fetchTable(name: string): Promise<unknown> {
  const response = await fetch(`${SURVIVOR_JSON_URL}/${name}.json`);
  if (!response.ok) {
    throw new Error(`Downloading ${name}.json failed: HTTP ${response.status}`);
  }
  return response.json();
}

async function readJson(name: string): Promise<unknown> {
  return JSON.parse(await readFile(dataFile(name), "utf8"));
}

function printSection(title: string, lines: readonly string[]) {
  if (lines.length === 0) return;
  console.log(`\n${title}:`);
  for (const line of lines) console.log(`  - ${line}`);
}

/** A handful of castaways covering the edge cases most likely to be wrong. */
function pickSpotChecks(castaways: readonly Castaway[]): Castaway[] {
  const by = (score: (c: Castaway) => number) =>
    castaways.reduce((best, c) => (score(c) > score(best) ? c : best));

  const picks = [
    by((c) => c.seasons.length), // most appearances
    by((c) => c.immunityWins), // most immunity wins
    by((c) => c.ageAtDebut), // oldest at debut
    by((c) => -c.ageAtDebut), // youngest at debut
    castaways.find((c) => c.gender === "NB"),
    castaways.find((c) => c.aliases.some((alias) => alias.includes(" "))),
    castaways.find((c) => c.bestFinish === 3 && c.seasons.length > 1),
    castaways[Math.floor(castaways.length / 2)], // an ordinary one
  ];
  return [...new Set(picks.filter((c) => c !== undefined))];
}

await main();
