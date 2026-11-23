# CLAUDE.md

## Project

A daily web game where players guess a mystery Survivor castaway in 8 guesses. After each guess, every column shows whether it matches the answer, is close, or is higher/lower (inspired by Poeltl). Everyone gets the same castaway each day, and players can share their results.

This is a portfolio project. The owner is a senior React engineer who reviews every change at the code level. Prioritize readability, explainability, and correctness over speed or cleverness.

## Workflow rules

- For any new feature or multi-file change, propose a plan first and wait for approval before editing.
- Keep changes small and focused on one concern. Don't touch unrelated files, and don't refactor opportunistically. Suggest refactors separately instead.
- Don't add dependencies without asking first and explaining why the benefit is worth it.
- Don't change the castaway data schema or `data/` contents without asking.
- Never invent or "fill in" castaway stats from memory. Data must come from the import script or be flagged for manual verification.
- Add or update tests alongside every logic change.
- Don't commit. The owner reviews diffs and commits.
- After each change, summarize what changed, why, and how to verify it.

## Stack

- Next.js (App Router) with TypeScript in strict mode
- CSS Modules for styling
- Vitest for unit tests, Playwright for end-to-end tests (added later)
- ESLint + Prettier
- Deployed on Vercel

## Architecture

- `src/lib/game/`: pure, framework-free game logic, fully unit tested. The core is `compareGuess(guess, answer)`, which returns a result for each column. No React or Next.js imports are allowed here.
- The answer must never reach the client before the game ends. A server action or route handler takes a guess and returns only the per-column hints. The answer is revealed only after a win or after the 8th guess.
- Daily puzzle: puzzle number = days since launch date, with the reset at midnight America/New_York. The puzzle number indexes into a curated answer schedule, so it's deterministic and the same for everyone.
- Client state (the day's guesses, streak, guess distribution) lives in localStorage, keyed by puzzle number.
- `data/castaways.json` is validated against a Zod schema in tests and at build time.

## Data model

```ts
type Castaway = {
  id: string;               // slug, e.g. "parvati-shallow"
  name: string;             // display name
  aliases: string[];        // nicknames for autocomplete, e.g. "Boston Rob"
  gender: "M" | "F" | "NB";
  debutSeason: number;
  seasons: number[];        // all seasons played, ascending
  bestFinish: number;       // 1 = winner; best placement across all appearances
  immunityWins: number;     // individual immunity wins, summed across appearances
  ageAtDebut: number;
};
```

Every castaway can be guessed. Daily answers come only from a curated pool of memorable castaways, stored in a separate list of ids.

## Column rules

| Column | Match (green) | Close (yellow) | Otherwise |
|---|---|---|---|
| Debut season | equal | within 3 | grey + arrow |
| Seasons played | identical set | any shared season | grey |
| Appearances | equal | — | grey + arrow |
| Best finish | equal | within 2 | grey + arrow |
| Immunity wins | equal | within 1 | grey + arrow |
| Age at debut | equal | within 3 | grey + arrow |
| Gender | equal | — | grey |

Arrows point toward the answer's value (↑ means the answer's number is higher). For best finish, a lower number means a better placement, so the UI should make the arrow direction unambiguous.

Yellow cells also show an arrow for numeric columns.

## Sharing

The share text is an emoji grid with no spoilers, e.g. `<GameName> #12 4/8` followed by one row per guess. It's copied to the clipboard, or the Web Share API is used on mobile.

## Content and legal

- The game is unofficial. Use no CBS or Survivor logos, official branding, or cast photos.
- Data comes from the Survivor Wiki (CC BY-SA). Credit it in the footer and the README.

## Out of scope for now

Accounts, leaderboards, contestant/season pages, dynamic share images, and a puzzle archive. Don't build toward these unless asked, but don't make choices that block them either.
