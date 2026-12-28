# Baseline Daily · Research fidelity review of all 14 games

27 December 2026 · [Audited web release 7eb74a5](https://github.com/emh/baseline/tree/7eb74a54b6f05c030aef48b5a953b044af7c711a/web) · Daily and Practice · iOS excluded

> Historical snapshot. The [implementation notes](../web/README.md) cover the 19-game revision. The accompanying simulation now runs against the revised generators.

## Decision

**Keep the games available for beta play. Treat the scores as performances on specific games.** The evidence does not support reading the profile as a comparison of underlying abilities. The most urgent problem is a score that a player can earn without doing the intended task. The clearest example is Picture Recall. The largest content gap is Mental Arithmetic. The largest scoring departure is Parallel.

| Decision | Evidence | Recommended action |
|---|---|---|
| Address before promoting score comparisons | A rule using only position in Picture Recall averaged 66.2% and passed comparison checks in 879 of 1,000 generated games. | Test and rebalance repeat schedules. Keep raw game results while evaluating the new forms. |
| Address before interpreting progress | Six perfect answers and 40 perfect answers can produce identical profile percentages in both timed arithmetic and symbols. A player who stops after six symbol responses can also qualify on speed. | Show output, attempts and time together. Check sustained participation. |
| Correct the scope now | Arithmetic covers one of three Zhou fluency tasks. No Math4Speed subtest is reproduced as administered. | Call this game **Two-digit Subtraction**. Separate any added operations and their records. |
| Explain adaptations | Mixed tracking, fixed pattern mapping in Same / Opposite, and short-form word, tower and angle games change what can be inferred. | Keep their game scores. Avoid labels implying a full study measure or population norm. |
| Keep in Practice pending tests | Missing Link has 40 triples, Dot Memory accepts minimal distraction, and Parallel excludes all small starting offsets. | Resolve these design questions before putting them into a shared scored rotation. |

### What was checked

I checked 23 Science link entries, corresponding to 20 distinct URLs for 19 publications. Some papers appear under multiple games. Mental Rotation links twice to the same study. I compared four things separately for each game below. **Coverage** lists the source conditions and missing tasks. **Implementation** compares stimuli, timing and responses. **Score** compares outputs and exclusions. **Decision** separates useful shortening from avoidable changes. A missing control task matters when interpreting a claim that depends on the control. It need not become another game.

The ten deployed frontend files checked matched the checkout byte for byte. The server review used the release source and local tests, without reading production responses. The [generators](../web/server/exercises.mjs), [shared model](../web/public/model.mjs), [daily player](../web/public/game.mjs), [score calculation](../web/server/scoring.mjs), [practice definitions](../web/public/drills.mjs), [practice player](../web/public/practice.mjs), [profile](../web/public/profile.mjs) and [Worker](../web/server/worker.mjs) were checked separately from the [player instructions](../web/public/library.mjs). The two older audits describe earlier builds.

Primary methods were available for the principal procedures below, sometimes through indexed text or manuscript copies. Historical Kirchner and Shepard–Teghtsoonian evidence was limited to records or abstracts. Hunter and the second Towers paper were checked at abstract level. Math4Speed details come from its abstract and indexed manuscript sections. I checked Singh's actual supplement. The published descriptions do not establish every randomization rule, omitted-response convention, artwork or fitted scoring routine. No original software, licensed item sets, player data, hardware latency measurements or external validation sample were used.

## Daily games

### 1 · Mental Arithmetic — narrowest coverage

**Coverage.** [Zhou et al., arithmetic tests and analysis](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2015.01364/full) tested schoolchildren in two supervised sessions. Computational fluency combined **three** timed tasks. The table separates all three. The paper also tested quantity comparison and figure matching, controlled for reaction time, digit span, mental rotation, visual tracing and matrix reasoning, and examined school mathematics outcomes. More or Less covers part of the quantity comparison. Baseline does not reproduce the broader analysis.

| Two minutes per task | Source design | Baseline |
|---|---|---|
| Simple subtraction | 92 items, first number at most 18, one-digit difference, two options, error of 1–3 | Absent |
| Complex subtraction | 96 two-digit pairs, most borrow, two options, error of 1 or 10 | Present |
| Complex multiplication | 76 two-digit by one-digit items with carrying, four options, errors based on 1, 10 and 100 | Absent |

**Related source.** [Math4Speed](https://pubmed.ncbi.nlm.nih.gov/40208705/) tested addition, subtraction, multiplication and division independently on paper with young adults. Each operation had 50 problems in two minutes, split equally between simple and complex forms in the [methods manuscript](https://lirias.kuleuven.be/retrieve/01da78f0-bebe-494e-ab34-1a97351521f1#page=12). It varied carrying, borrowing and operand complexity. This is eight timed minutes before instructions. Baseline shares an operation and time limit with that test. Its two-choice item count, response method and difficulty mix differ. Addition and division are absent from both Baseline and Zhou’s arithmetic set.

**Implementation.** Baseline sets exactly 72 borrowing problems, 24 of each signed distractor, equal answer sides, first operand 32–99 and difference at least 12. Three examples precede play. Zhou reports four or six practice trials with feedback. Exact operand sampling and the 75% quota are ours. Half our items can be distinguished using only the units digit. The distractor design is supported, but full subtraction on each trial cannot be inferred.

**Score.** Baseline uses correct minus wrong. This agrees with the two-choice case of the paper's guessing correction. Zhou also describes averaging correct counts across three tasks. Our points do not recover that composite. A four-choice variant would require a different correction if following the same formula. The profile uses correct divided by attempted and permits six attempts. It can hide major fluency differences.

**Decision.** Keep the two-minute subtraction task under a precise name. If breadth is the goal, choose between completing Zhou's three tasks and adapting all four Math4Speed operations. Those are different design goals. Use separate sessions, warmups, item specifications and histories. Rotating operations on different days would be a further adaptation. Do not mix their raw points into one trend.

### 2 · Picture Recall — a strong protocol match with a weak spot

**Coverage.** [Shepard & Teghtsoonian (1961)](https://pubmed.ncbi.nlm.nih.gov/13911664/) studied recognition with varying intervals between number repetitions. [Ashford et al., Test paradigm and Data analysis](https://journals.sagepub.com/doi/10.3233/JAD-190167) provide the direct online design. They also report demographic analyses of first tests. Baseline does not reproduce those analyses, the earlier slide-show version or a clinical reference population.

**Implementation.** We match 50 presentations, 25 unique images, five categories of five, 25 repeat events including five second repeats, three initial new pictures and runs capped at four. Ours use five illustrations per foreground motif drawn from 45 geometries, with independent sky colours. The study used photographs. Two intervening pictures is our added rule. The generator shuffles a valid starting sequence by 250 attempted swaps. We did not recover the study's exact sequence or lag distribution. Each geometric layout must reappear across editions eventually. Two sets of 25 from 45 necessarily overlap by at least five layouts.

**Score.** The three-second maximum, 500 ms minimum, 300–2,900 ms accepted responses, errors from misses and false alarms and mean correct recognition time follow the paper closely. We report points out of 50. Comparison gates require at least 60% correct, fewer than ten false alarms and at least 15 hits. A very early press can end exposure at the minimum yet count as no response. This matches the reported behaviour.

**Finding.** Over 1,000 generated rounds the first half averaged 8.45 repeats and the second 16.55. A response rule that never saw the images, withholding on positions 1–25 and responding at 700 ms on positions 26–50, scored **56–76%, mean 66.19%**, and qualified 879 times. Repeating the unchanged rule on a separate 1,000 seeds gave **66.36% and 864 qualifying rounds**. This demonstrates a positional cue in our generator. It does not establish how often real people use it or whether the study had the same cue. Requiring repeats to follow first sightings naturally creates some imbalance.

**Decision.** Prioritize comparing alternative schedules with the same published constraints. Examine lag distributions, predictable positions and rules using only trial number across held-out seeds. Preserve a meaningful spread of delays. Forcing equal halves can create a different shortcut. Report hits and false alarms alongside score and verify on returning players before interpreting improvement.

### 3 · Mental Rotation — the new 3D task

**Coverage.** [Shepard & Metzler, pp. 701–703](https://facultypsy.hope.edu/psychlabs/exp/rotate/readings/ShepardMetzler_1971.pdf) used eight participants, 1,600 presentations per person over eight to ten sessions, ten angles in 20° steps, both rotation axes, reflected controls, repeated views and both pure and mixed blocks. Baseline uses only mixed blocks, one response per cell, and 0°, 40°, 80°, 120°, 160° and 180°. It omits 20°, 60°, 100° and 140°. Four of 24 trials are zero-angle, two identical and two reflected. The original allocated one tenth of pairs to zero. This difference was explicitly accepted in beta.

**Implementation.** We retain simultaneous perspective views, ten face-connected cubes and three elbows. [Our view bank](../web/scripts/rotation.mjs) has 100 original structures checked for handedness and visibility. The paper used ten objects including mirror partners and carefully selected views. We sample 24 structures without repeating one in the round. Browser shading, size, key/tap controls, a five-second cap and 200 ms transition after answers differ from controlled viewing, a warning tone, lever responses and response-terminated presentation.

**Score.** The source examined mean decision time across angular disparities, especially correct Same judgments by rotation type. Our score is hits of 24 with omissions as misses, plus a median across both answer types and separate single Same times. There is only one chance at each angle per axis. Wrong or late responses remove observations, potentially selectively at larger angles. Six attempts suffice for comparison.

**Decision.** Keep this compact version and the zero reference. Describe the table as individual trials. Estimating degrees per second or an individual's reliable angle slope would require many more observations, balanced across difficulty and repeated forms.

### 4 · Anagrams — one performance round

**Coverage.** [Hunter (1959)](https://doi.org/10.1111/j.2044-8295.1959.tb00697.x) examined five-letter solution times and letter rearrangement. [Critcher & Rosenzweig, Study 2](https://static1.1.sqspcdn.com/static/f/409296/23086683/1396598644017/Critcher_performance.pdf#page=3) examined beliefs about improvement. They used two sets of 20 six-letter words, two minutes each, free order, revealed first-round solutions and varied intervening judgments. Baseline contains one round. It cannot measure prediction error or improvement between the two.

**Implementation.** Skip and return preserve choice with an extra navigation cost. Items arrive one at a time with immediate acceptance. The bank has 434 target letter sets and 520 accepted words, including 60 sets with multiple answers. This is a finite vocabulary. Pack selection advances by 20 per week. After 21 weeks some targets must recycle. Across 1,000 synthetic Practice packs, zero to four items per pack were only a swap away from the designated target. Alternative solutions could be closer still. This is a difficulty proxy, not Hunter's exact measure.

**Score and decision.** Solved count is appropriate for the round. One solution permits comparison. Preserve alternative answers, check spelling variants, balance rearrangement distance and solution counts, then calibrate against observed solve rates. The second round and reflection questions are unnecessary unless the product intends to measure metacognition.

### 5 · Object Tracking — deliberately combined conditions

**Coverage.** [Pylyshyn & Storm (1988)](https://pubmed.ncbi.nlm.nih.gov/3153671/) studied detection of changes to tracked items versus distractors among ten objects. Our final selection procedure follows [Singh et al., TMB MOT](https://www.jmir.org/2023/1/e45028/). Their full version had two warmups, then six trials each at three, four and five targets, increasing speed within each block. The short version had six five-target trials without warmups. We implement neither complete schedule.

**Implementation.** Each half contains all three loads. The first always starts with three. There is one global speed ramp, two seconds to learn targets, five seconds of motion and nine seconds to select among 12. Our colours, paths, collision handling and starting grid are custom. The first half's three-target round always gets the lowest nominal speed. Two appearances per load cannot separate load effects from speed and path difficulty.

**Score.** Hits out of 24 weight five-target rounds more than three-target rounds. Singh reports percent recovered. For exactly k random choices among 12, expected hits are k²/12 per trial, so the mixed game expects 8.33/24, or 34.7%. Partial selections change that expectation. We require one selection per round for comparison, and reject when the worst round's average frame interval exceeds 30 ms. [Singh supplement, Table S2](https://jmir.org/api/download?alt_name=jmir_v25i1e45028_app1.docx&filename=42adc30ac5625990088b7615ea60fda5.docx) confirms the frame threshold for short administrations. The aggregation and participation rules are ours.

**Decision.** Keep the requested mixed game, label it as such and show recovery by target count. Balance encounters and speed exposure across editions. The source found weaker within-person reliability for tracking than for response-time tasks, even under its own procedures.

### 6 · Two-Back — good match on cadence and accuracy

**Coverage.** [Kirchner (1958)](https://pubmed.ncbi.nlm.nih.gov/13539317/) supplies historical context for changing spatial information and age differences. The direct task is [Basner et al.'s Fractal 2-Back](https://pmc.ncbi.nlm.nih.gov/articles/PMC4691281/) as specified by [Beard et al., pp. 2 and 4](https://ntrs.nasa.gov/api/citations/20190025239/downloads/20190025239.pdf). The latter does not require a progression through one-, two- and three-back. Those would be new conditions.

**Implementation.** We match 62 presentations, 1.75 seconds each, 15 matches and a response only to targets. Our first two are watch-only, leaving 15 targets and 45 nontargets. We pick eight of 14 custom branching patterns and disallow immediate repeats. The branch count and centre marker provide relatively simple cues. Near matches and lure frequencies are uncontrolled. A rule in the generator is not proof that the published software used it.

**Score.** Balanced accuracy follows Beard. The source also reports mean response time on matching responses. Baseline stores response timestamps but omits that outcome and lacks the draw timestamp used by Symbol Match. Three marks anywhere qualify. In simulation, marking only the first three eligible items gave 46.7–60%, mean 49.99%. That chance-level mean is expected. The concern is that silent disengagement afterwards qualifies.

**Decision.** Keep balanced accuracy. Record hit latency, errors and engagement over time, check late-frame exposure, audit patterns for simple verbal coding and trial a participation rule sensitive to long gaps. A stricter minimum can also remove genuinely poor performance. Test that bias before enforcing one.

### 7 · Symbol Match — closest match to the selected speed task

**Coverage.** [Singh et al., TMB DSM](https://www.jmir.org/2023/1/e45028/) describe a 90-second full task with three practice probes and a 30-second mobile form. Baseline implements the former. [Perzl et al., Methods](https://journals.sagepub.com/doi/10.1177/10731911231213845) used a 180-second phone test, analyzed shorter cumulative segments, and examined errors and response efficiency. Their other procedures included vigilance and Go/No-Go. A 90-second segment of that task is a different instrument.

**Implementation.** Six visible glyphs, two per digit, probe above the key, three responses, keyboard or touch, fixed mapping during the round and three warmups agree with Singh. Our probe deck uses six-item permutations without adjacent duplicates. Warmup has a constant key and play shuffles it. Across 1,000 seeds, an average 2.02 of the three practiced glyphs changed correct digits. The paper does not settle whether the mapping should carry over.

**Score.** Median correct latency matches the primary outcome. We time from the animation frame submitting the prompt, not verified display onset. The six-correct and 50% gates in [Table S2](https://jmir.org/api/download?alt_name=jmir_v25i1e45028_app1.docx&filename=42adc30ac5625990088b7615ea60fda5.docx) concern the short form. We apply them to 90 seconds and require onset data. Six correct responses followed by inactivity still qualify.

**Decision.** Keep median latency and display throughput. Disclose the key switch explicitly. Check practice interference, input device effects and time coverage before treating the score as a stable speed measure.

## Practice-only additions

These games keep a browser-local best. They do not feed the daily chart, Worker history or percentile pools. A best is a selected extreme and usually improves with more attempts. It cannot estimate average performance.

### 8 · Echo Path — forward recall only

**Coverage.** [Brunetti et al., Procedure](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2014.00939/full) administered forward and backward span in counterbalanced order, followed by 24 forward trials one item above each participant's forward span. They included three practice sequences per task and analyzed response timing. The app takes only the forward progression. It cannot compare recall direction, study performance above span or separate planning and tapping time.

**Implementation.** Nine locations, 500 ms flashes one second apart, starting at two items and advancing after at least one success per length are well supported. eCorsi allows several trial counts and has a two-trial standard mode. We use two randomly generated paths per length through nine, a different square layout, no repeated position within a path, no second tap on an already selected square, numbered responses, a ten-second recall limit and a later go cue. The study cued with the last flash. We allow the same sequence again on the second attempt. This occurred at least once in 16 of 1,000 generated decks.

**Score and decision.** Longest exact replay is a reasonable forward game score. Numbered feedback and blocking repeats assist recall. Prevent duplicate paths and balance path lengths and crossings. Consider replacing numbers with a brief acknowledgment and adding familiarization. Keep the forward label. Backward recall merits a separate exercise if desired. The nominal maximum is about 264 seconds including transitions and countdown, close enough to five minutes to test first-time completion.

### 9 · Missing Link — same puzzle family, no transfer of norms

**Coverage.** [Bowden & Jung-Beeman (2003)](https://pubmed.ncbi.nlm.nih.gov/14748508/) combined eight experiments with 289 participants and published difficulty data for 144 items at 2, 7, 15 and 30 seconds. The [methods](https://doi.org/10.3758/BF03195543) distinguish the short experiments, which also used a later target word, from the two 30-second neuroimaging experiments, which did not. The experiments included familiarization. The subsequent target is therefore not a missing part of our chosen 30-second variant.

**Implementation.** We show five triples from 40, offer retries, typed answers, skipping and solution feedback. The bank cycles in eight completed five-item sets if local storage persists. Drawing occurs on start, so abandoned games consume items too. The paper avoided using solutions as clues elsewhere. In our bank six distinct solutions also occur as clues. All 40 rows have just one accepted answer. This does not prove each has a unique defensible solution. Neither compound direction nor lexical familiarity is balanced across draws.

**Score and decision.** The paper reported per-item solve rates and solution times, including differences between clues that all take the answer on the same side and those with mixed positions. We count solves out of five. An uncalibrated five-item score is highly sensitive to English vocabulary and prior exposure. Review alternate answers, separate first exposure from repeats, check regional usage and time-to-solution, then build matched forms using pilot data. Until then keep this a word game in Practice.

### 10 · More or Less — one session of a broader visual-perception experiment

**Coverage.** [Zhou et al., Numerosity comparison and Figure matching](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2015.01364/full) used three sessions of 40 comparisons and a separate visual figure-matching task. The visual control was central to the study's question about the relationship with arithmetic. We use one 40-trial session and omit that control. Inferring arithmetic aptitude or an isolated number sense from our score would bypass the question the study investigated.

**Implementation.** We use 5–32 dots per side, a 200 ms flash, one-second blank, and split trials equally between matching total dot area and matching average dot area. Each of ten ratios has both winning sides under both area conditions. The range 1.12–2.00 matches the text. The exact ratio grid is ours. For example the paper's Figure 2 includes 1.42 and 1.14, which are not in the generator. A two-second post-flash timeout, early acceptance during exposure and no tutorial further distinguish play. The authors also analyzed occupied area, size, density and circumference. We do not run those checks for each generated pair.

**Score and decision.** The study reported accuracy and response time. We record correct choices out of 40 and discard timing, ratio-specific accuracy and area-condition differences. Report those in a pilot, examine whether shortcuts predict the winning side, and measure actual exposure on different displays. A single total does not estimate a discrimination threshold.

### 11 · Towers — planning puzzle with few trials

**Coverage.** [Shallice (1982), pp. 204–205](https://doi.org/10.1098/rstb.1982.0082) examined planning in clinical and control groups. Twelve problems included four of depth two or three, four of depth four and four of depth five. The paper reports first-attempt solutions within 60 seconds and discusses correction-sensitive scoring. [The linked follow-up](https://pubmed.ncbi.nlm.nih.gov/17928014/) manipulated problem structure. Search depth and the order in which subgoals become obvious can matter independently of minimum moves.

**Implementation.** Baseline retains three pieces and capacities of three, two and one. It uses shapes as well as colour, allows legal top moves only, shows the optimum and gives 45 seconds each for four problems, one per depth from two through five. Half the game is in the easiest group versus one third of the original. The solver confirms shortest paths. Across the generator's six canonical start configurations there are 28, 36, 29 and 28 directed pairs by depth before piece relabeling. It does not match forced detours, number of optimal routes or goal ambiguity.

**Score and decision.** We count optimal solves out of four, and show completions and excess moves on solved puzzles. A single slip costs a quarter of the maximum. The player can continue after a slip. Record first-move delay, total time and excess moves for a richer behavioural account. Stratify structural difficulty before daily use. Do not treat the four-point score as a clinical planning measure.

### 12 · Same / Opposite — mixed performance only

**Coverage.** [Davidson et al., §§3.2, 3.3.3 and 4](https://www.devcogneuro.com/Publications/Davidsonetal-directional%20Stroop-2006.pdf#page=7) compared 20 same-side, 20 opposite-side and 20 mixed trials in order. Participants practiced before the first two. Researchers also tested Pictures, Arrows and abstract shapes under different memory loads. The single-rule blocks establish comparison performance. Their omission is reasonable for a game but prevents estimating the cost of mixing rules relative to single-rule performance. A within-mixed switch versus stay comparison would answer a different question.

**Implementation.** The current 20-trial mixed game uses the adult 750 ms exposure plus a 500 ms gap. The longer 2,500 ms presentation used with younger children was not an adult level ladder. The study balanced pattern assignments across participants, matched luminance and used a physical response box. We fix solid to same, striped to opposite, retain a rule prompt and use black and striped patterns without calibrated luminance. Five instances of each side-rule combination still produce **4–18 rule changes** across 1,000 shuffled blocks of 19 transitions.

**Score and decision.** First response only, under 200 ms recorded as early, median correct time, and separate early, wrong and missed counts. Our score divides by 20 even when anticipations occur. The study excluded anticipations from its accuracy denominator and analyzed their rate separately. The paper's prose uses both “faster than” and a strict greater-than rule at 200 ms. Baseline accepts exactly 200 ms. Keep mixed-only, control switches and response repetitions across editions and show the denominator. Avoid calling this a measure of pure inhibition or a switch cost.

### 13 · Dot Memory — close sequence, weak distraction requirement

**Coverage.** [Sliwinski et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC5690878/) embedded this in a 14-day ambulatory design with surveys, symbol search, dot memory and N-back in a fixed order, plus comparison to laboratory measures. Their battery and aggregation were part of the reliability study. Our two-trial best lacks those conditions.

**Implementation.** Three locations on a 5×5 grid for three seconds, eight seconds finding Fs among Es, then reconstruction, twice. We use monochrome positions, seven Fs per replenishing board, 15 seconds to recall and performance feedback between grids. The study used three red dots and a one-second intertrial delay. We permit a score after only one F per grid. Incorrect letter taps carry no cost. A player can spend most of the delay rehearsing or simply tap every letter.

**Score and decision.** Both use spatial distance with exact recall at zero. Ours finds the minimum total one-to-one Euclidean distance and averages per dot then across both trials. The paper supports distance error but does not establish exact equivalence of the matching and normalization. We also invalidate incomplete grids. Record letters attempted, hits, errors and timing across the delay. Test the association between distraction effort and recall before choosing an exclusion rule. Do not reward cursory participation as equivalent effort.

### 14 · Parallel — biggest difference in outcome

**Coverage.** [Basner et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC4691281/) describe the Cognition line task and its difficulty dimensions. [Beard, Ahumada & Holden (2019), pp. 2 and 4](https://ntrs.nasa.gov/api/citations/20190025239/downloads/20190025239.pdf) give the version closest to our controls. Their reference line was 6.06 cm with a randomized location and orientation. The other center was 6.93 cm away. Four test lengths were used. They report accuracy as a fitted psychometric slope and a separate response-time analysis involving zero or small differences below 12° and an error condition. The report does not fully specify the fit or every trial-selection detail.

**Implementation.** Both use 12 alignments and 2° steps. We randomly present each relative length three times. The source specifies four lengths, not necessarily those frequencies. We have fixed left and right centers and a separation-to-reference-length ratio of 160/132 ≈ 1.21 versus 6.93/6.06 ≈ 1.14. Scale depends on screen size. We impose 15 seconds and require confirmation instead of self-paced play. Our start formula adds an even offset from 20° through 160° before wrapping at 180°. Thus **every shortest initial offset is 20–90°** and perfect alignment is always reachable. The 12,000 synthetic trials confirmed the bounds.

**Score and decision.** We report mean absolute final error modulo 180°, require all 12 confirmations and save a local low score. We do not measure response time or estimate a slope. If the small differences refer to initial offsets, none of our trials could enter that analysis. If they refer to final error, we still lack timing. Keep the label “mean alignment error in degrees.” Recover the exact scoring specification before claiming equivalence. Pilot near-aligned starts, record turn count, time, overshoots and final error, and assess deadline effects separately.

## Conclusions across games

### What the other battery tasks mean for coverage

- **Cognition.** The [ten-test battery](https://pmc.ncbi.nlm.nih.gov/articles/PMC4691281/) contains motor praxis, visual object learning, fractal two-back, abstract matching, line orientation, emotion recognition, matrix reasoning, digit symbol substitution, balloon risk and vigilance. Baseline borrows two specific tasks here. Picture Recall, Symbol Match and Object Tracking use other protocols. In particular the NASA report's “Object Tracking” denotes a motor pointing task. It is unrelated to tracking several moving targets. The report also studied separate fine motor batteries.
- **TestMyBrain.** [Singh et al.](https://www.jmir.org/2023/1/e45028/) used a full battery, onboarding and three daily short assessments for 10 or 15 days. Baseline takes DSM and MOT, leaves out gradual-onset continuous performance and choice reaction time, and does not replicate the schedule or counterbalancing. Distinct tests in the same battery are not missing levels. There is no basis here for transferring a battery score to Baseline.
- **Repeated play.** [Research on Cognition practice and stimulus-set effects](https://pmc.ncbi.nlm.nih.gov/articles/PMC7375457/) directly addresses why new items alone do not establish equivalent forms. A stable ranking between people and accurate measurement of change within a person are separate questions. [Sliwinski et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC5690878/) report high reliability for aggregated between-person measures alongside substantially smaller within-person estimates. Those values do not belong to this app.

### How to read the profile

The default polygon averages up to four eligible results of the latest version played by the selected date per exercise. Its inputs have different denominators and different incentives. Arithmetic and symbols use attempted accuracy. Anagrams and rotation use fixed totals. Picture Recall includes correctly withholding. Two-Back uses balanced accuracy. Tracking weights each target equally. If a player marked every Two-Back image, they would score 50% balanced accuracy. Random full selection in tracking expects 34.7%. There is no common performance scale. Comparing polygon area is unjustified.

Same-day percentiles improve control of item differences, but describe a self-selected group on one edition. Ten qualifying players are enough for display ten minutes after the UTC day ends. That is a display choice, not an individual norm. Ties use midranks. At exactly ten players a unique top score is the 95th percentile. Historical snapshots may include different versions for friends when common-day filtering is disabled. Show version, player count, ties and actual raw metric.

### Recommended sequence

1. **Before relying on comparisons**, test schedules against simple no-content strategies. Start with Picture Recall. Examine coverage of the whole time window in Two-Back, Symbol Match and Arithmetic. A diagnostic flag is preferable to silently excluding slow or low-scoring players without evidence.
2. **Before broadening the catalog**, change the arithmetic title and decide which battery to pursue. In Science distinguish the direct procedure from historical, related and control studies. Explicitly list dropped conditions and score changes, even when the game is deliberately shorter.
3. **Before promoting a Practice title**, pilot distinct first-exposure and repeat forms. Fix Dot Memory participation, duplicate Echo paths and Missing Link alternatives. Match switches, tower structure and quantity ratios between editions. Resolve what Parallel is intended to measure.
4. **Before claiming personal improvement**, run counterbalanced alternate forms in returning volunteers. Track exposure number, device/input, completion and intervals. Compare within-person differences on matched forms, practice trends, ceiling/floor rates, trial-level speed and accuracy and uncertainty by game. Set a meaningful change target first and size the pilot for it. Keep repeat-player and first-time cohorts separate. A daily game can remain useful without a claim of cognitive transfer.

## Reproduction and limits

Run `node docs/fidelity-checks.mjs` and `node docs/protocol-checks.mjs` from the root. Run `npm test` inside `web`. The [new diagnostic](fidelity-checks.mjs) uses the production generation and scoring functions locally, deterministic seeds 0–999, a second set of picture seeds named `holdout-0` through `holdout-999`, and constructed responses. The existing suite passed all 28 tests. The schedules are samples, not observed human play. The anagram diagnostic samples the practice generator. The Tower enumeration counts directed pairs from the generator's six canonical starts before renaming. The picture rule uses legal timings and the scorer's default uninterrupted state. No results were submitted.

Most timing claims describe intended browser deadlines. Drawing occurs on animation frames and physical exposure varies. More or Less can finish a flash on an early choice. Same / Opposite and other practice timers rely on frame callbacks. The daily player flags interruptions and motion quality, while local practice bests lack equivalent coverage checks. Real tap latency, display timing, participant understanding, regional vocabulary, item difficulty and test–retest reliability remain unmeasured. These are the boundaries of a source and implementation audit.

## Science link inventory

These are the links shipped in the app. The relevant sections above also link to methods or author copies when available.

| Game | Links in the audited release |
|---|---|
| Mental Rotation | [Shepard & Metzler · 1971](https://pubmed.ncbi.nlm.nih.gov/5540314/) · [Full paper · 1971](https://facultypsy.hope.edu/psychlabs/exp/rotate/readings/ShepardMetzler_1971.pdf) |
| Anagrams | [Hunter · 1959](https://doi.org/10.1111/j.2044-8295.1959.tb00697.x) · [Critcher & Rosenzweig · 2014](https://doi.org/10.1037/a0034129) |
| Mental Arithmetic | [Zhou et al. · 2015](https://doi.org/10.3389/fpsyg.2015.01364) · [Related arithmetic research · 2025](https://pubmed.ncbi.nlm.nih.gov/40208705/) |
| Object Tracking | [Pylyshyn & Storm · 1988](https://pubmed.ncbi.nlm.nih.gov/3153671/) · [Singh et al. · 2023](https://www.jmir.org/2023/1/e45028/) |
| Two-Back | [Kirchner · 1958](https://pubmed.ncbi.nlm.nih.gov/13539317/) · [Basner et al. · 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4691281/) · [Beard et al. · 2019 · pp. 2, 4](https://ntrs.nasa.gov/api/citations/20190025239/downloads/20190025239.pdf#page=2) |
| Symbol Match | [Singh et al. · 2023](https://www.jmir.org/2023/1/e45028/) · [Perzl et al. · 2024](https://journals.sagepub.com/doi/10.1177/10731911231213845) |
| Picture Recall | [Shepard & Teghtsoonian · 1961](https://pubmed.ncbi.nlm.nih.gov/13911664/) · [Ashford et al. · 2019](https://doi.org/10.3233/JAD-190167) |
| Echo Path | [Brunetti et al. · 2014](https://doi.org/10.3389/fpsyg.2014.00939) |
| Missing Link | [Bowden & Jung-Beeman · 2003](https://pubmed.ncbi.nlm.nih.gov/14748508/) |
| More or Less | [Zhou et al. · 2015](https://doi.org/10.3389/fpsyg.2015.01364) |
| Towers | [Shallice · 1982](https://pubmed.ncbi.nlm.nih.gov/6125971/) · [Problem structure · 2007](https://pubmed.ncbi.nlm.nih.gov/17928014/) |
| Same / Opposite | [Davidson et al. · 2006](https://pubmed.ncbi.nlm.nih.gov/16580701/) |
| Dot Memory | [Sliwinski et al. · 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC5690878/) |
| Parallel | [Beard et al. · 2019](https://ntrs.nasa.gov/api/citations/20190025239/downloads/20190025239.pdf#page=2) |
