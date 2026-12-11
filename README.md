# Survivordle

A daily guessing game for fans of the US TV series _Survivor_. You have 8 guesses to find the mystery castaway. After each guess, every column shows whether your guess matches the answer, is close, or is higher or lower. Everyone gets the same castaway each day.

This is an unofficial fan-made game. It is not affiliated with or endorsed by CBS or _Survivor_.

## Running locally

Requires Node.js 24 or later.

```sh
npm install
npm run dev
```

Then open http://localhost:3000.

| Script                     | What it does                                        |
| -------------------------- | --------------------------------------------------- |
| `npm run dev`              | Start the dev server                                |
| `npm run build`            | Production build (also validates the castaway data) |
| `npm test`                 | Unit tests (Vitest)                                 |
| `npm run typecheck`        | TypeScript type check                               |
| `npm run lint`             | ESLint                                              |
| `npm run format:check`     | Prettier check                                      |
| `npm run import:castaways` | Regenerate `data/castaways.json` (see below)        |

## How it works

- **Game logic** lives in `src/lib/game/` as plain, framework-free TypeScript with unit tests. `compareGuess(guess, answer)` produces the hint for each column.
- **The answer stays on the server.** Guesses go through a server action (`src/app/actions.ts`) that returns only the hints. The answer is revealed only after a correct guess or the 8th guess.
- **The daily puzzle** is the number of days since launch, with the reset at midnight in New York. That number indexes into a fixed answer schedule, so everyone gets the same castaway.

## Data

`data/castaways.json` is generated, never edited by hand:

```sh
npm run import:castaways
```

The script downloads the [survivoR](https://github.com/doehm/survivoR) dataset from a pinned commit, converts it to this game's format (`src/lib/import/`), applies any hand corrections from `data/overrides.json`, validates the result, and prints a report of anything worth reviewing. To pick up newer data, bump the pinned commit in `scripts/import-castaways.mts` and review the diff.

How each stat is derived:

- **Seasons:** US seasons only. A season that is still airing is left out until it finishes.
- **Best finish:** the castaway's best placement across their seasons (1 = winner).
- **Immunity wins:** individual immunity challenges won on their own. Immunity earned as part of a group doesn't count.
- **Age at debut:** age during their first season.

## Credits and licenses

Castaway data comes from **[survivoR](https://github.com/doehm/survivoR)** by Daniel Oehm and contributors, used under the MIT License:

> MIT License
>
> Copyright (c) 2021 Daniel Oehm
>
> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

survivoR's data is sourced from:

- **Wikipedia**, [Survivor (American TV series)](<https://en.wikipedia.org/wiki/Survivor_(American_TV_series)>) and related articles. Text is available under the Creative Commons Attribution-ShareAlike license; see [Wikipedia:Copyrights](https://en.wikipedia.org/wiki/Wikipedia:Copyrights).
- **The [Survivor Wiki](https://survivor.fandom.com/)** on Fandom. Community content is available under the Creative Commons Attribution-ShareAlike license; see [Fandom licensing](https://www.fandom.com/licensing).

No logos, official branding, or cast photos are used.
