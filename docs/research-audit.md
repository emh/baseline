# Baseline Daily • Research protocol audit

25 December 2026 · Web release [19ffcf1](https://github.com/emh/baseline/tree/19ffcf1/web) · All seven games and all 14 Science citations. The iPhone app has separate protocols.

**Decision.** Keep the beta described as research-inspired games. Arithmetic most closely matches one published task. Anagrams closely matches one experimental round. The other five combine published elements with substantive changes. No linked study establishes the reliability of this implementation, the seven-axis profile or changes in a player's abilities. The most important fixes concern which results enter profiles and what a score measures.

**Revision note.** This is the pre-change assessment. The subsequent beta revised all seven tasks. See the [live protocol definitions](../web/public/library.mjs) for current instructions and [scoring](../web/server/scoring.mjs) for eligibility rules. The diagnostic script reports results for the checked-out version.

## Findings by game

| Game | What carries over | Main divergence | Recommended decision |
|---|---|---|---|
| Mental Rotation | Same versus reflected judgments | New 2D pair task, accuracy replaces analysis of response time by angle | Fix the short final trial and describe the hybrid |
| Anagrams | Item count, length, duration, flexible order | Custom difficulty, online answer checks | Keep format, remove network delay |
| Mental Arithmetic | Problem count, choices, duration, distractors and points | No guided practice, new item bank | Keep points, add familiarization |
| Object Tracking | Three-target block, five seconds of motion, increasing speeds | Easier than the studied short test, no device quality check | Keep accessible variant, separate versions |
| Two-Back | Target count, cadence, matching rule and balanced accuracy | Different stimulus complexity and visible time | Cite the direct protocol, check difficulty |
| Symbol Match | Visible key, response mapping, 90 seconds | Different primary score and screening | Fix measurement and quality gates first |
| Picture Recall | Counts, order constraints and recognition decision | Image sampling, pacing, valid response window and exclusions | Keep colour independence, correct the protocol description |

### 1. Mental Rotation

[Shepard & Metzler (1971)](https://facultypsy.hope.edu/psychlabs/exp/rotate/readings/ShepardMetzler_1971.pdf) presented eight adults with 1,600 pairs of drawings of three-dimensional objects, half congruent and half reflected. Time to decide as angular disparity changed was central. [Cooper (1975)](https://www.sciencedirect.com/science/article/pii/0010028575900031) examined angular planar forms classified relative to learned standards, including advance preparation conditions.

Baseline combines simultaneous pairs with flat, asymmetric seven-tile shapes. There are three same and three mirror judgments at each of 45°, 90°, 135° and 180°. It scores correct out of 24 and gives one median for correct decisions. Neither paper specifies this short form. A pooled median cannot show the angle effect. If testing that effect, analyze correct same-shape trials by angle across multiple sessions and report uncertainty.

**Timing defect.** A response adds a 200 ms blank inside a 120 s cap. After 23 legal responses at 4,999 ms each, the last pair gets only 423 ms. Give each trial its full five seconds by budgeting the blanks separately, or explicitly describe a shared time limit. Check display onset on the actual device. See [turn timing](../web/public/model.mjs), [drawing](../web/public/art.mjs) and [game loop](../web/public/game.mjs).

### 2. Anagrams

[Hunter (1959)](https://bpspsychub.onlinelibrary.wiley.com/doi/abs/10.1111/j.2044-8295.1959.tb00697.x) measured five-letter solution times and showed why letter displacement matters. [Critcher & Rosenzweig (2014), Study 2](https://static1.1.sqspcdn.com/static/f/409296/23086683/1396598644017/Critcher_performance.pdf#page=3) had undergraduates do two rounds. Each used 20 six-letter items, two minutes and free order. Participants saw solutions and answered questions between rounds. The study examined expectations of improvement.

Baseline matches a single round and scores words solved. It shows one scramble at a time, allows revisiting and accepts alternative English solutions from its defined list. The study does not establish equivalent difficulty for these words or validate a verbal-ability scale. Random scrambles vary in displacement and number of valid answers. The [client](../web/public/game.mjs) blocks further word input while awaiting each [server check](../web/server/worker.mjs), consuming timed play. At 250 ms per check, 12 checks cost about three seconds. Allow immediate local checks with server verification at submission. Calibrate by observed solve rates, including alternate answers. Keep ALIGNS and SIGNAL equivalent.

### 3. Mental Arithmetic

[Zhou et al. (2015), Complex subtraction and Data analyses](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2015.01364/full) studied 424 schoolchildren aged 8–11. Baseline matches the 96 two-digit subtractions, predominantly borrowing, two alternatives, ±1 or ±10 distractors, two minutes and correct minus incorrect scoring. The study used Q/P keys, mental calculation and a practice session with correctness feedback. Baseline uses touch or arrows and optional separate practice. The exact 72 borrowing problems, operand constraints and balanced distractor and answer positions are [generator choices](../web/server/exercises.mjs).

[Math4Speed (2025)](https://pubmed.ncbi.nlm.nih.gov/40208705/) used paper and pencil and four separate two-minute operation blocks with 50 items each. It supplies context only. Keep the current subtraction format, provide short unscored examples with feedback, and show attempts alongside accuracy. Neither sample supplies norms for the beta.

### 4. Object Tracking

[Pylyshyn & Storm (1988)](https://pubmed.ncbi.nlm.nih.gov/3153671/) studied tracking up to five of ten objects and detecting changes. [Singh et al. (2023), TMB Multiple Object Tracking](https://www.jmir.org/2023/1/e45028/) used 18 full trials in blocks of six at loads of three, four and five, after two practice trials. Their short task used six five-target trials. Targets were marked, then moved among identical dots for five seconds before selection. Speed increased and the outcome was percentage recovered.

Baseline deliberately takes the three-target block. It uses 12 dots, two seconds of highlighting, five seconds of custom motion and nine seconds of selection. It accepts partial sets. Points out of 18 convert directly to percentage recovered. The article does not establish that our dot count, trajectories, selection deadline or standalone three-target reliability match their short test. Keep three for usability. Compare it separately from old five-target play. Add a shape cue during highlighting and selection as a backup for colour.

[Singh supplement, Table S2](https://jmir.org/api/download?alt_name=jmir_v25i1e45028_app1.docx&filename=42adc30ac5625990088b7615ea60fda5.docx) excluded tracking administrations with frame time over 30 ms. Our [animation](../web/public/game.mjs) advances by elapsed time even when frames drop. Measure frame delivery and test a quality rule on target devices. The supplement does not specify how to aggregate isolated slow frames. Their study also found comparatively weak within-person tracking reliability. Avoid interpreting small swings as cognitive change.

### 5. Two-Back

[Kirchner (1958)](https://pubmed.ncbi.nlm.nih.gov/13539317/) supplies historical background. [Basner et al. (2015), Fractal 2-Back](https://pmc.ncbi.nlm.nih.gov/articles/PMC4691281/) specifies 62 successive fractal stimuli. A stronger direct source missing from Science is [Beard, Ahumada & Holden (2019), pp. 2 and 4](https://ntrs.nasa.gov/api/citations/20190025239/downloads/20190025239.pdf). It supports 62 patterns, 15 two-back targets, 1.75 s per pattern and averaging target and non-target correct rates. The earlier design notes understated the support for balanced accuracy.

Baseline excludes the first two context positions and weights 15 targets and 45 non-targets equally as groups. It selects eight of 14 simple radial designs. The [renderer](../web/public/game.mjs) hides each for its final 100 ms, yielding 1.65 s nominal visibility and a 1.75 s response window. Among 1,000 generated rounds, 809 contained at least one run of three identical patterns. A triple is a legitimate match, but immediate repetition can also cue the answer. The papers reviewed do not establish a ban on triples. Check lure counts, recognizability and difficulty across editions before imposing extra constraints. Add the direct NASA citation and disclose the blank interval.

### 6. Symbol Match

[Singh et al. (2023), TMB Digit Symbol Matching](https://www.jmir.org/2023/1/e45028/) used six symbols in three visible columns, sequential probes and touchscreen or keyboard input. Baseline matches the 90-second full duration. Singh's full test included three practice trials, and its short version lasted 30 seconds. The published probe appeared above the key. Baseline places it below and uses shuffled blocks containing each glyph once, with no immediate duplicates.

**The primary outcome changed.** Singh used median correct response time. Baseline ranks by correct minus half the errors. It displays a secondary median based on intervals between submissions, including rendering delay. For example, a player with 70 correct and 20 errors scores 60 points, ahead of 59 error-free answers, regardless of their respective correct response medians. [Perzl et al. (2024), Methods](https://journals.sagepub.com/doi/10.1177/10731911231213845) used an adapted 180-second smartphone task, including analyses of shorter segments. Its efficiency measure does not validate our points formula.

[Singh Table S2](https://jmir.org/api/download?alt_name=jmir_v25i1e45028_app1.docx&filename=42adc30ac5625990088b7615ea60fda5.docx) excluded short assessments below 50% accuracy or six correct. Those are useful pilot criteria, not established cutoffs for our 90-second task. Record actual probe onset, include guided practice and show median correct latency with error rate and trial count. Keep game points separate. If ranking by time, reverse the ordering and version the score.

### 7. Picture Recall

[Shepard & Teghtsoonian (1961)](https://pubmed.ncbi.nlm.nih.gov/13911664/) is historical background on continuous recognition. [Ashford et al. (2019), Methods](https://journals.sagepub.com/doi/10.3233/JAD-190167) is the closest procedure. It used 25 distinct photographs, five from each of five conceptual groups, and 25 repeat presentations including five second repeats. The opening three were new and runs of new or repeated items were capped at four.

Version 3 follows the counts and runs. Five scenes appear once, 15 twice and five three times. That distribution implements the natural reading of the five second repeats. We add two intervening scenes between appearances and exclude colour-only distinctions. The paper does not prescribe those additions. Baseline samples 25 layouts from 45, without balancing the five foreground motifs. **Only 8 of 1,000** seeded rounds had five of every motif. Sample five distinct geometries per motif if using motifs as category proxies. This still leaves illustrated variations substantially different from the study photographs.

The study advanced on response with a 500 ms minimum, capped presentation at 3 s and counted responses in the 300–2,900 ms window. Baseline holds each slot for 3 s, hides the image for the last 100 ms and accepts a tap throughout the slot. The study reported errors and mean correct recognition time and flagged low accuracy, excessive false alarms or too few hits. Baseline awards correct decisions out of 50, reports hits and false alarms, and accepts any nonempty attempt. A single hit and no other responses earns 26/50. Preserve colour accessibility. Decide explicitly whether to match the study pacing and scoring window or to retain synchronized rounds and label the differences. Avoid medical pass/fail labels.

## Cross-game risks and next steps

1. **Separate completion from score eligibility.** [Scoring](../web/server/scoring.mjs) permits any nonempty response set. One correct response then waiting out Arithmetic or Symbols yields 100% accuracy in the default chart, though the game score is only one point. One correctly marked target and no other taps yields 53.3% balanced accuracy in Two-Back. The [Worker](../web/server/worker.mjs) stores interruptions but does not exclude them from histories or ranks. Under fixed pacing a backgrounded tab can earn correct rejections on unseen items. Retain raw outcomes, flag interruptions and sparse data, and suppress comparisons where exposure or effort cannot be established. Pilot eligibility thresholds by exercise.
2. **Protect comparisons across revisions.** Daily ranks already compare the same edition and version with at least ten scored players. The [rolling profile](../web/public/model.mjs) groups by exercise alone. My synthetic 50% five-target and 100% three-target pair produced one 75% tracking value. Split history at material protocol changes. Participant percentiles are descriptive. Four sessions and ten players are product choices. The [profile](../web/public/profile.mjs) also compares unlike quantities on a common radius, including solved fraction, attempted accuracy and balanced accuracy. Give the native result, denominator, version and sample size priority. Never infer a cognitive strength from polygon area.
3. **Measure stimulus exposure.** Record first painted frame, input time, missed frames, tab visibility and connection waits. Separate device and input effects. Validate a small number of fixed, counterbalanced forms on returning players before making longitudinal claims. [Singh's design](https://www.jmir.org/2023/1/e45028/) included familiarization and repeated batteries several times per day, a different schedule from once per exercise per week.
4. **Publish a recipe per version.** For each game identify the direct task source, historical papers, timing, ways to respond, omissions, exceptions, score and quality rules. The Science tab already discloses some adaptations. Prioritize the missing NASA scoring citation, substitute outcomes and the actual visibility windows.

## Evidence boundaries and reproduction

I checked [game descriptions](../web/public/library.mjs), [stimulus generation](../web/server/exercises.mjs), rendering, input, Worker scoring and comparison code. The closest protocols were checked against primary methods or author reports. Some older background sources were available as abstracts or bibliographic records only, particularly Kirchner and Shepard & Teghtsoonian. Unreported details are unknown. No inference about proprietary item banks, exact equivalence or psychometric validity follows from these checks.

From the repository root run `node docs/protocol-checks.mjs` for the audit examples, then `cd web && npm test` for existing regression tests. The audit used deterministic seeds 0–999, synthetic responses and no player data. All 1,000 picture sets had the required 5/15/5 distribution and 25 distinct geometries after colour removal. All 14 existing tests passed. The diagnostic counts describe these generated samples. They are not participant outcomes or estimates of reliability.
