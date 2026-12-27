# Baseline Practice • Protocol audit

27 December 2026. Compared the [released Practice code](https://github.com/emh/baseline/tree/52a3bb8/web/public) with the cited studies. The [earlier daily audit](research-audit.md) predates the original seven games’ revisions. This review covers the seven additions, plus the practice variant of Object Tracking. It checks procedures and code. It does not establish measurement reliability or validate browser timings on every device.

## Same / Opposite

[Davidson et al. (2006), §§3.2, 3.3.3 and 4](https://www.devcogneuro.com/Publications/Davidsonetal-directional%20Stroop-2006.pdf#page=7) gave participants 20 same-side trials, 20 opposite-side trials and 20 mixed trials. The first two establish performance with each rule held constant. That comparison lets the researchers examine the cost of mixing rules. It gives little reason to offer three standalone game levels. The researchers used longer presentations with young children. That manipulation does not establish a progression for adults.

**Release reviewed.** Players chose one block. A response immediately ended the response window, with up to two seconds to respond and 450 ms of feedback. Even an immediate guess could earn a point.

**Change in this audit.** Play only 20 mixed trials. Randomize five instances of each combination of side and rule. Show the dot for 750 ms and follow it with a 500 ms gap, accepting only the first response across those 1,250 ms. Exclude responses under 200 ms from hits and median correct time. Report early, wrong and missing responses separately. A fresh best-score key prevents old single-rule scores carrying over. The game still fixes the mapping, retains an on-screen rule reminder, omits the preceding blocks and warmups, and uses total hits out of 20. The study counterbalanced mapping, controlled stimulus luminance and calculated accuracy among correct and incorrect responses excluding anticipations. A perfect game score says nothing about the cost of switching relative to the two omitted blocks.

## Other practice games at the time of review (52a3bb8)

| Game and source | What matches | What differs and why it matters |
|---|---|---|
| [Echo Path · Brunetti et al. (2014)](https://doi.org/10.3389/fpsyg.2014.00939) | Nine locations, 500 ms flashes at one-second intervals, forward reproduction by touch. | eCorsi started at length two, progressed according to success and tested both directions. We give eight fixed sequences, a different layout, a later recall cue, numbered taps and ten seconds to answer. We score exact sequences. Do not report span. |
| [Missing Link · Bowden & Jung-Beeman (2003)](https://pubmed.ncbi.nlm.nih.gov/14748508/) | Three cues combine with a common word. The 30-second condition is shared. | The paper reports 144 items at 2, 7, 15 and 30 seconds. We use five of 40 independently assembled triples, retries, skips and 10, 20 or 30 seconds. Only 30 overlaps. Published solution rates cannot grade our items. Review alternate answers before any competitive use. |
| [More or Less · Zhou et al. (2015)](https://doi.org/10.3389/fpsyg.2015.01364) | Two arrays, 5–32 dots, 200 ms exposure, one-second blank after choice, half matching total area and half matching average dot area. | We use one 40-trial session with a single ratio and a two-second post-flash limit. The study used three sessions, ratios from 1.12 to 2.00 and familiarization. We omit the study's analysis of additional visual cues such as density. Fixed-ratio hits cannot estimate a discrimination threshold. |
| [Towers · Shallice (1982)](https://doi.org/10.1098/rstb.1982.0082) | Three pieces, unequal capacities, a goal and minimum moves. | The original used 12 problems grouped by 2–3, 4 and 5 moves and reported first-attempt performance within 60 seconds. We use four generated puzzles at one depth, shape labels, 45 seconds and optimal solves. The solver verifies path length. [Problem structure](https://pubmed.ncbi.nlm.nih.gov/17928014/) also matters, so equal move counts need not be equally difficult. |
| [Dot Memory · Sliwinski et al. (2018)](https://pmc.ncbi.nlm.nih.gov/articles/PMC5690878/) | The default uses three locations on a 5×5 grid, three seconds to memorize, eight seconds of F-among-E distraction, two trials and distance error. | Two and four dots are custom. We add a 15-second deadline, require one F per grid, show feedback, and minimize total one-to-one distance before averaging per dot. The paper describes distance error but does not establish our exact matching implementation. One F still allows substantial rehearsal time. |
| [Parallel · Beard et al. (2019), pp. 2, 4](https://ntrs.nasa.gov/api/citations/20190025239/downloads/20190025239.pdf#page=2) | Twelve line pairs, arrow controls and two-degree steps. | The report uses four physical test lengths, randomized reference placement, self-paced trials and a fitted psychometric slope. Ours fixes line centers, selects one of three relative lengths, allows 15 seconds, and reports mean absolute angular error. Even-degree starting angles make exact alignment attainable. The score has different units and interpretation. |
| [Object Tracking · Singh et al. (2023)](https://www.jmir.org/2023/1/e45028/) | Six progressively faster trials per load and five seconds of motion. All three loads were studied. | The full assessment included warmups and all three loads. The short assessment used five targets only. We isolate a load with custom trajectories and selection timing. Practice bests are separate because chance recovery differs across loads. |

## Changes after review

The revised Practice catalog uses a single format per game. Object Tracking version 4 starts with three targets, then varies the count so each half includes three, four and five once. Both daily and practice games score up to 24 hits. Interleaving the counts is a Baseline adaptation. Same / Opposite follows the mixed format described above. The table describes the earlier release.

- Echo Path starts at two taps and presents two forward sequences at each length. One success advances the player. Two failures end play. The result is the longest exact reproduction, up to nine taps. The layout, paths, cue and ten-second recall deadline remain custom.
- Missing Link keeps the 30-second condition. Dot Memory keeps three dots. These retain the bests for the respective unchanged conditions.
- More or Less uses ten ratios from 1.12 to 2.00 with both area conditions and both winning sides per ratio. The specific ratios and balancing are ours.
- Towers progresses from two through five moves, one puzzle per depth. Parallel mixes the four published relative lengths, three trials each. Both retain the deadlines and scores described above.
- Revised protocols use fresh local record keys. Daily results and profiles are unaffected.

## Next decisions

Keep the new games in Practice. For Missing Link, changing deadlines alone cannot recover the published item statistics. For Parallel, retain the intuitive degrees label and avoid comparing scores with the paper's fitted measure.

The [game definitions](../web/public/drills.mjs), [timing and input](../web/public/practice.mjs) and [regression tests](../web/tests/drills.test.mjs) describe the implementation. The timer uses animation frames. A delayed frame or background tab can change exposure. Browser automation can check transitions and scoring but cannot verify physical display duration.
