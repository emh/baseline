# Baseline Daily

[Play at emh.io/baseline](https://emh.io/baseline/) · [Research notes](../docs/daily-exercises.md) · [iPhone app](../README.md)

The browser game is a separate product with its own scores. Its frontend uses ES modules, CSS and SVG. A Cloudflare Worker serves the API and persists editions, responses, daily scores, comparison links and analytics in D1. Wrangler is the only development dependency.

## Local development

Use Node 22.13+ and run these commands from this directory.

```sh
npm ci
npm test
npm start -- --port 4187 --ip 127.0.0.1
```

Open [the local game](http://127.0.0.1:4187/). Local play uses the local D1 database under `.wrangler/`. Tests use their own temporary Worker and database. No production login is required to play locally.

## Game rules

- The launch week starts December 21, 2026. From December 28 the calendar rotates through 16 games per cycle, beginning with Mental Arithmetic. The home page shows the current UTC week. The first start pins the day's items and ordering in D1.
- Everyone playing the same day receives the same stimuli. A browser gets a single timed daily round. Refreshing resumes the running clock. Practice uses new seeds and stays separate from daily scores.
- An empty response set is unscored. The Worker checks submitted answers, timestamps and trial order and computes the result. It accepts delayed submissions for up to ten minutes, capped at ten minutes after midnight UTC. Retries return the original result. This is a casual game with client-side input timing. Browser storage can be cleared, and public code and visible stimuli make cheating possible.
- During beta, the private radar includes the last 365 eligible Daily and Practice rounds in completion order. Each round gets its own timeline step. Sharing and friend comparisons use Daily only.
- [Radar goals](public/radar.mjs) are provisional game design targets, independent of player data. Map raw results linearly between 0, 50, 75 and 100, clamping beyond the endpoints. Use up to four latest current-version scores per game. Average games equally within each area, treating Echo Path and Reverse Path as one family. Omit unplayed games. These targets express a design choice about comparable achievements, with no population norms or evidence of equivalent difficulty.
- The Science tab gives task instructions, scoring and paper links. All exercises are custom adaptations. Individual differences in device, experience, and question difficulty influence scores. No diagnostic interpretation or general training benefit is established.

## Protocol revisions

The [research audit](../docs/web-fidelity-audit.md) describes the previous beta. Current versions are in [model.mjs](public/model.mjs). The Science tab describes the revised protocols, sources and eligibility rules. The Worker keeps each submitted result in the game record and leaves the profile score null for excluded attempts. Interrupted rounds never qualify. The client estimates prompt onset during the rendering frame, so timing still depends on the display and input device.

The beta retains old records. A public launch reset is a separate decision. Changing task versions alone does not reset a browser identity, historical rows or comparison links.

## Data and sharing

The browser stores a random bearer credential and a draft for an active daily. D1 stores a hash of the credential, scored responses, timing data, coarse viewport category and input type. Clearing the browser loses access. A result share is plain text. An optional comparison URL identifies a fixed snapshot containing day, exercise, version, score, response count and elapsed time. A new snapshot replaces the previous link. Revoke a link in Profile before clearing browser storage.

The private Anagramish analytics Worker reads aggregates through its `BASELINE_DB` D1 binding. It counts visits, unique browsers, starts and valid completions in both modes, traffic sources and approximate country/region. The visits table holds the referring host. Attribution includes UTM tags. No analytics key, Cloudflare credential or D1 access is shipped in the Pages frontend.

## Repeat-play study

Run `node ../docs/fidelity-checks.mjs` for synthetic checks. The second-half-only Picture Recall strategy qualified in 0 of 1,000 runs and 0 of 1,000 holdout runs with this generator. These checks cannot establish reliability.

For consenting volunteers, assign half to `?form=A#practice` followed by `?form=B#practice` and half to the reverse order. Use the same game, device and input method on both visits. These fixed forms are for the pilot only. Ordinary practice uses fresh seeds. Set the target change, interval and sample size before interpreting results. Look for form and order effects separately.

The offline script accepts a private JSON array of rows from the following read-only query via `node scripts/beta.mjs < private-export.json`. Keep exports outside the repository. It computes completion and eligibility counts, within-player differences by order, standard errors and word-item solve rates by observed exposure. First exposure means first recorded in the available data. Skipped, abandoned and interrupted sessions can bias estimates. There are no validated norms yet.

```sql
SELECT g.visitor_id, g.exercise, g.version, g.mode, g.practice_seed,
       g.start_ms, g.elapsed_ms, g.result, g.responses, g.interrupted, e.items
FROM games g LEFT JOIN editions e ON e.day=g.day AND g.mode='daily'
ORDER BY g.start_ms
```

Regenerate the matched tracking paths with `node scripts/tracking-bank.mjs > server/tracking-bank.mjs`. An encounter begins inside 0.18 field widths and resets beyond 0.22. We sample the central 64 of 220 candidates for each load and speed. The speed bands, participation checks and item balancing are beta design choices.

## Production

1. After API or schema changes, run `npm test` then `npm run deploy` with Wrangler signed in to the emh account. This applies pending migrations and publishes only the API to `baseline-daily.emh.workers.dev`. The existing D1 database is named `baseline-daily`. Keep historical migrations unchanged.
2. Push to `main`. The [Pages workflow](../.github/workflows/pages.yml) runs the tests, checks the production API accepts `https://emh.io`, and deploys only `web/public/` to GitHub Pages. The Worker deploy is separate. When changing the API, allow older browser versions to keep working.
3. The Anagramish deployment discovers the production D1 binding by name. Redeploy that project's analytics Worker if the database is replaced.

`public/library.mjs` contains the sources, rules and UI labels. `server/exercises.mjs` generates the stimuli. `public/model.mjs` provides the shared timing and motion rules. `server/scoring.mjs` scores the responses. The two apps share no personal data.

## Redraw

[Experiment 1 in Cunningham (1980)](https://doi.org/10.3758/BF03213779) investigated reconstruction order. Baseline uses original connected figures with six lines on nine dots, including two diagonals through the centre. The generator balances straight and bent diagonal pairs and avoids repeated figures under reflection or rotation within a game.

Each of six trials has five seconds of study, two seconds of blank space, up to twenty seconds to draw and two seconds of visual feedback. The Worker counts matching undirected segments from the final drawing, including partial drawings at timeout. The maximum is 36. The timing and score are our adaptations. The game measures performance on this recall task and has no established transfer to imagery vividness.

## Mental Arithmetic

One 120-second game mixes 48 typed problems. Every four include each operation once, with six simple and six complex items per operation over the full deck. One correct answer earns one point. This mixed score is our adaptation of the four separate Math4Speed tests. Historical single-operation games keep their original labels and scores. The two-choice Two-digit Subtraction game is retired. Its historical scores remain separate.

## Mental Rotation v3

Daily and practice rounds use 24 different ten-cube structures. Each of 0°, 40°, 80°, 120°, 160° and 180° appears once per answer and rotation type. The two 0° Same pairs provide a no-turn comparison. Results show individual correct Same times by type, with no fitted speed estimate. The five-second trial cap and accuracy score are game adaptations of [Shepard and Metzler (1971)](https://pubmed.ncbi.nlm.nih.gov/5540314/).

Run `node scripts/rotation.mjs` from this directory to regenerate the view bank, then `npm test` to verify geometry, visibility and scoring. The Worker samples the stored poses. The browser projects them in perspective as SVG. Versions 1 and 2 retain the planar generator and renderer for historical editions.
