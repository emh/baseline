# Seven daily exercises

Research and design notes for [Baseline Daily](https://emh.io/baseline/). The [iPhone methods](methods.md) describe the separate native app. The notes below include proposed pilot checks and refinements. See the [web implementation](../web/README.md) and [public task descriptions](../web/public/library.mjs) for the shipped rules.

## What the iPhone app actually uses

The iOS app has custom code and stimuli. A paper may establish the original experimental effect, describe a later procedure, or evaluate a particular instrument. These are different kinds of evidence. None of the papers below tested this code.

| Current exercise | Direct source and implementation |
| --- | --- |
| Mental Rotation | [HED task description](https://www.hedtags.org/hed-resources/hed-task/tasks/hedtsk_mental_rotation.html). [Spatial.swift](../Baseline/Assessments/Spatial.swift) constructs three tiled shapes and shows twelve pairs. Six are mirrored. Each of four angles occurs three times, with 4.85 seconds to respond and a 150 ms blank. The app records accuracy and median correct response time. |
| Multiple Object Tracking | [HED task description](https://www.hedtags.org/hed-resources/hed-task/tasks/hedtsk_multiple_object_tracking.html). Six rounds with three targets among eight discs, four seconds of motion and a total of 18 target selections. |
| Digit Symbol Substitution | [HED task description](https://www.hedtags.org/hed-resources/hed-task/tasks/hedtsk_symbol_substitution.html). A randomized nine-symbol key and one minute to tap digits. |
| Psychomotor Vigilance | [Basner, Mollicone & Dinges, 2011](https://pubmed.ncbi.nlm.nih.gov/22025811/) and the [brief PVT manual](https://www.millisecond.com/library/v7/psychomotorvigilancetest/psychomotorvigilance_brief/psychomotorvigilancetest_brief.manual). Three minutes with a filled circle and a touch pad. |
| Go/No-Go | The 80/20 split comes from the high-load condition in [Hepsomali et al., 2019, experiment 2](https://knowledge.lancashire.ac.uk/id/eprint/25957/). Baseline uses its own circles, crosses and one-second cadence. |
| N-back | [PsyToolkit’s two-back procedure](https://www.psytoolkit.org/library/nback2.html) informed the letter timing. The app presents 40 letters, with 12 targets after two context letters. [Kirchner, 1958](https://pubmed.ncbi.nlm.nih.gov/13539317/) is the foundational study. |
| Word Recall | The [NACC immediate recall instructions](https://files.alz.washington.edu/documentation/uds3-np-c2t-instructions.pdf) informed pacing and intrusion scoring. Baseline shows ten written words once and accepts typed responses. The [Rey task](https://dictionary.apa.org/rey-auditory-verbal-learning-test) uses repeated spoken lists. |

## A week of challenges

Use one shared edition per day. Shuffle the seven tasks once per week, excluding a repeat across the Sunday–Monday boundary. Everyone sees the same items and order for that edition. Each person gets one scored attempt and can practise on separate items. Budget up to three minutes of play, 30 seconds of instruction and a short unscored example. Test the total first-visit time on phones.

The scores here describe performance on a task. The seven skills overlap. Treat every new item set, web control and scoring change as something to test.

### 1. Mental rotation · 2 minutes

**Play.** Decide whether two flat figures can match by rotation alone. Try 24 pairs with a five-second limit each. Report correct out of 24, with median time on correct trials as a secondary measure.

**Research.** [Shepard & Metzler, 1971](https://pubmed.ncbi.nlm.nih.gov/5540314/) used drawings of 3D objects. [Cooper, 1975](https://www.sciencedirect.com/science/article/pii/0010028575900031) studied reflected and standard 2D shapes. A [later study, §2.2](https://www.mdpi.com/2073-8994/16/2/172) describes a timed card task and a computerized pairwise comparison. The 24-pair format is a proposed adaptation.

**Design check.** Use a fresh set of asymmetric shapes, balanced by complexity. Reject any shape that can match its own mirror by rotation. Put three same and three mirror trials at each of 45°, 90°, 135° and 180°. In testing, look for the classic increase in correct response time with angle. A returning player who learns three silhouettes may bypass rotation.

### 2. Anagrams · 2 minutes

**Play.** Solve up to 20 six-letter jumbles in any order. Allow skipping and returning. Count solved words. Show a shareable sequence of solved and skipped positions without letters.

**Research.** [Hunter, 1959](https://bpspsychub.onlinelibrary.wiley.com/doi/10.1111/j.2044-8295.1959.tb00697.x) studied how people solve five-letter anagrams. [Gilhooly & Johnson, 1978](https://journals.sagepub.com/doi/10.1080/14640747808400654) investigated difficulty. [Critcher & Rosenzweig, 2014, study 2](https://doi.org/10.1037/a0034129) used the two-minute, 20-item, six-letter format. That experiment studied predictions of improvement. It gives a concrete procedure, with no claim that the result measures general verbal ability.

**Design check.** Use a curated vocabulary per language. Accept all legitimate solutions or remove ambiguous puzzles. Pilot individual scrambles as well as target words. Match difficulty across editions using solve rates and time. Keep language pools separate.

### 3. Mental arithmetic · 2 minutes

**Play.** Choose the right result for two-digit subtraction, such as 73 − 48 with options 25 and 35. Use two large buttons or the corresponding keyboard keys. Share correct minus incorrect, with both counts visible.

**Research.** [Zhou et al., 2015, computational fluency and data analyses](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2015.01364/full) used a two-minute, two-choice complex subtraction task and a correction for guessing. It was studied in children. For adult arithmetic fluency, [Loenneker et al., 2025](https://pubmed.ncbi.nlm.nih.gov/40208705/) evaluated Math4Speed on paper with two minutes per operation. The complete four-operation test exceeds this product’s time budget.

**Design check.** Hold the proportion of borrowing problems, distractor distances and left/right answer positions constant. Keep multiplication as a separate future task or calibrate it independently.

### 4. Object tracking · about 2 minutes

**Play.** Track three highlighted dots among identical moving dots and select them after motion stops. Increase the speed over six rounds. Report targets recovered out of 18.

**Research.** [Pylyshyn & Storm, 1988](https://pubmed.ncbi.nlm.nih.gov/3153671/) established the tracking paradigm. [Singh et al., 2023](https://www.jmir.org/2023/1/e45028/) describe a two-minute mobile version with five targets, five seconds of movement and six rounds. We use the six three-target trials from the longer study format as the basis for a lighter daily version. The iPhone app currently uses a lighter load.

**Design check.** Control disc size, spacing and speed relative to the playing field. Replay deterministic trajectories and flag sustained frame drops. Check whether a small phone introduces a penalty.

### 5. Two-back · about 2 minutes

**Play.** Tap whenever a pattern matches the pattern two positions earlier. Report hits and false alarms. For the running score, average the hit rate and the correct rejection rate, giving matches and nonmatches equal weight.

**Research.** Start with [Kirchner, 1958](https://pubmed.ncbi.nlm.nih.gov/13539317/). The [Cognition battery paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC4691281/) describes a fractal variant. A [NASA study](https://ntrs.nasa.gov/api/citations/20190025239/downloads/20190025239.pdf#page=2) used 62 patterns with 15 matches and 1.75 seconds per image. The proposed scoring rule is a product choice.

**Design check.** Balance near-matches one and three steps back. Pilot visually distinct patterns. A player who never taps would receive 50% balanced accuracy. Treat an unresponsive run as incomplete.

### 6. Symbol matching · 90 seconds

**Play.** Use a visible key to match six symbols to three possible numbers. Keep the key fixed for that day. Report correct matches and errors. For the proposed points system, subtract half a point per wrong answer so random three-way taps have zero expected gain.

**Research.** [Singh et al., 2023](https://www.jmir.org/2023/1/e45028/) describe a 90-second digit-symbol matching task and a 30-second version. Their outcome is median correct response time. [Perzl, Riedl & Thomas, 2024](https://journals.sagepub.com/doi/10.1177/10731911231213845) evaluated short smartphone segments of a related substitution task. The points system above would need its own evaluation. Record their timing measure too.

**Design check.** Use original, equally legible glyphs. Balance digit frequencies and compare touch with keyboard play before pooling results.

### 7. Picture recognition · up to 2½ minutes

**Play.** Watch 50 pictures and tap only when a picture returns. Five scenes appear once, 15 twice and five three times. Mark all 25 repeats, including third appearances. Start with three new scenes and allow at most four consecutive new scenes or four consecutive repeats. Baseline also keeps at least two intervening pictures between appearances of a scene and uses a fixed three-second pace. Score out of 50 by adding correctly identified repeats and correctly ignored new pictures. Also show false alarms.

**Research.** [Shepard & Teghtsoonian, 1961](https://pubmed.ncbi.nlm.nih.gov/13911664/) is early continuous recognition research. [Ashford et al., 2019](https://journals.sagepub.com/doi/10.3233/JAD-190167) describe an online 50-picture procedure with up to three seconds per image. This round tests recognition over varied gaps, while two-back asks about exactly one position in the recent past.

**Design check.** Use original or cleared photographs, preloaded before the clock starts. Match image memorability and repeat distances. Exclude images used in recent editions. Flag runs with no response.

## Results and comparisons

1. **Share the result immediately.** Use an edition number, exercise name, raw score and spoiler-free pattern. Keep failed and unfinished rounds distinct. For example, “Edition 42 · Rotation · 21/24 · 2.3 s median.” Give the user control over sharing.
2. **Compare like with like.** With enough comparable first attempts, calculate the percentage of players beaten plus half of ties for each edition. A player beating 70% and tying 10% receives 75. Freeze the comparison when that edition closes. Label the reference as participating players. Size and composition of the player pool can change over time.
3. **Keep seven histories.** An initial design is to average the last four eligible edition ranks per exercise. Label each spoke with the number of sessions and last play date. Leave missing results blank. Early on, show raw histories and head-to-head results on common editions. A sparse pool cannot supply trustworthy percentile ranks.
4. **Animate observations honestly.** Use weekly snapshots. Only change a spoke after a new result. A friend overlay should use the same eligible editions and comparable input conditions. Show raw scores alongside the diagram. A separate personal view can compare raw performance with earlier attempts on equivalent forms. Avoid an overall score based on polygon area.
5. **Test the comparison itself.** Estimate repeatability across equivalent forms, practice effects, floor and ceiling rates, and the stability of the four-play average. Check whether players who outperform on one task consistently do so across repeats, and how strongly tasks overlap. Report uncertainty and suppress rankings for unstable tasks. [Hedge, Powell & Sumner](https://link.springer.com/article/10.3758/s13428-017-0935-1) explain why an experimental effect can replicate even when individual rankings are noisy. [Device research](https://pubmed.ncbi.nlm.nih.gov/33954913/) gives a reason to test input differences explicitly.

## What a public methods page should disclose

Give each task its own stable page with the research question, a practice item, the original study, the closest short-form study, exact web timing and score, changes from the paper, version history and an evidence statement. Distinguish published task designs from findings on this implementation. Record the origin and permitted use of every item bank, image and software component before publishing.

**First pilot.** Start with rotation, anagrams and subtraction. They offer three distinct interactions and easily explained scores. Test multiple equivalent editions with returning players before introducing comparative profiles. Use the remaining four to fill out the week once each has passed the same checks.
