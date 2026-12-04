import { connection } from "next/server";
import { Suspense } from "react";
import { Game } from "@/components/Game/Game";
import { castaways } from "@/lib/data/castaways";
import { LAUNCH_DATE } from "@/lib/game/constants";
import { getPuzzleNumber } from "@/lib/game/daily";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.main}>
      <h1 className={styles.title}>Survivordle</h1>
      <Suspense fallback={<p>Loading today’s puzzle…</p>}>
        <DailyGame />
      </Suspense>
    </main>
  );
}

/**
 * The puzzle number depends on the current time, so it must be computed per
 * request, not frozen at build time. With Cache Components, that means
 * awaiting connection() first, inside a Suspense boundary.
 *
 * Only the puzzle number and the public castaway list are passed to the
 * client. The answer stays on the server (see src/app/actions.ts).
 */
async function DailyGame() {
  await connection();
  const puzzleNumber = getPuzzleNumber(new Date(), LAUNCH_DATE);
  return <Game puzzleNumber={puzzleNumber} castaways={castaways} />;
}
