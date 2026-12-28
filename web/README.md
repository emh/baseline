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

- The launch week starts December 21, 2026. From December 28 the calendar rotates through 19 games in shuffled cycles, spacing out the five arithmetic games. The home page shows the current UTC week. The first start pins the day's items and ordering in D1.
- Everyone playing the same day receives the same stimuli. A browser gets a single timed daily round. Refreshing resumes the running clock. Practice uses new seeds and stays separate from daily scores.
- An empty response set is unscored. The Worker checks submitted answers, timestamps and trial order and computes the result. It accepts delayed submissions for up to ten minutes, capped at ten minutes after midnight UTC. Retries return the original result. This is a casual game with client-side input timing. Browser storage can be cleared, and public code and visible stimuli make cheating possible.
- Every game has a single score. Same-edition percentile charts use up to four recent eligible results of the same task version per exercise, within the last 365 scored dailies. A percentile is 100 × (worse scores + half the ties) / players, available for settled editions with at least ten scores. Lower values rank higher for Symbol Match, Parallel and Dot Memory. Other games rank higher scores first. No rank is assigned to missing plays. The percentile group consists of participating browsers.
- The Science tab gives task instructions, scoring and paper links. All exercises are custom adaptations. Individual differences in device, experience, and question difficulty influence scores. No diagnostic interpretation or general training benefit is established.

## Protocol revisions

The [research audit](../docs/web-fidelity-audit.md) describes the previous beta. Current versions are in [model.mjs](public/model.mjs). The Science tab describes the revised protocols, sources and eligibility rules. The Worker keeps each submitted result in the game record and leaves the ranking score null for excluded attempts. Interrupted rounds never qualify. The client estimates prompt onset during the rendering frame, so timing still depends on the display and input device.

The beta retains old records. A public launch reset is a separate decision. Changing task versions alone does not reset a browser identity, historical rows or comparison links.

## Data and sharing

The browser stores a random bearer credential and a draft for an active daily. D1 stores a hash of the credential, scored responses, timing data, coarse viewport category and input type. Clearing the browser loses access. A result share is plain text. An optional comparison URL identifies a fixed snapshot containing day, exercise, version, score, response count, elapsed time and available rank with cohort and tie counts. A new snapshot replaces the previous link. Revoke a link in Profile before clearing browser storage.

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

## Practice previews

The seven preview games in `public/drills.mjs` and Object Tracking practice run in the browser. These games keep personal bests by protocol in local storage and do not create Worker sessions. Practice tracking reuses the daily generator and animation with fresh paths. Both mix three, four and five targets twice each for 24 possible hits. The daily Worker allowlist, scoring, schedule and profile remain independent. Missing Link uses a shuffled bank of 40 triples, five per round. Its answer list is curated and may miss alternative solutions.

## Mental Rotation v3

Daily and practice rounds use 24 different ten-cube structures. Each of 0°, 40°, 80°, 120°, 160° and 180° appears once per answer and rotation type. The two 0° Same pairs provide a no-turn comparison. Results show individual correct Same times by type, with no fitted speed estimate. The five-second trial cap and accuracy score are game adaptations of [Shepard and Metzler (1971)](https://pubmed.ncbi.nlm.nih.gov/5540314/).

Run `node scripts/rotation.mjs` from this directory to regenerate the view bank, then `npm test` to verify geometry, visibility and scoring. The Worker samples the stored poses. The browser projects them in perspective as SVG. Versions 1 and 2 retain the planar generator and renderer for historical editions.
