# Assessment methods

These are original phone adaptations of the cited paradigms. The durations, stimulus sets and touch interactions below define this app’s version 1.0.0. The references describe the underlying tasks and do not validate these particular implementations.

## Psychomotor Vigilance

The [brief PVT study by Basner and colleagues](https://www.med.upenn.edu/uep/assets/user-content/documents/Basner2011-ValidityandsensitivityofabriefPVT.pdf) and [brief PVT technical manual](https://www.millisecond.com/library/v7/psychomotorvigilancetest/psychomotorvigilance_brief/psychomotorvigilancetest_brief.manual) informed the three-minute test, random one-to-four-second delay, false start rule and 355 ms lapse threshold. In Baseline, a circle fills. Touch the pad to respond. Early touches and responses faster than 100 ms count as false starts and are excluded from the median. A 10-second timeout counts as a lapse. A shortened final interval without a response is discarded.

## Go/No-Go

The task uses an [80% Go condition](https://knowledge.lancashire.ac.uk/id/eprint/25957/1/25957%20efficiency%20effectiveness%20and%20anxiety_FINAL.pdf) and scores omissions and commissions separately. In one minute, 48 circles and 12 crosses appear for 600 ms each, with a response window of one second. Tap for circles only. The first tap in each interval determines the response.

## N-back

The [PsyToolkit two-back description](https://www.psytoolkit.org/library/nback2.html) informs the 500 ms display and 2.5 s blank interval. Forty letters include twelve matches, with the first two letters serving as context. Tap only for a two-back match. Accuracy includes correct rejections. Median latency uses correct hits. Sensitivity is the difference between the normal quantiles of hit rate and false alarm rate. The [loglinear correction](https://hulacon.github.io/mmmdata/doc/code/behavioral_accuracy.html) adds 0.5 to each of the four response counts before calculating rates.

## Mental Rotation

The [mental rotation paradigm](https://www.hedtags.org/hed-resources/hed-task/tasks/hedtsk_mental_rotation.html) asks whether a transformation preserves the shape or reflects it. Twelve pairs of flat, asymmetric block figures balance same and mirror responses. Angles are 45°, 90°, 135° and 180°. Each pair allows 4.85 seconds for a response followed by a 150 ms blank. Timeouts count as errors. Median response time uses correct responses.

## Multiple Object Tracking

Following the [multiple object tracking paradigm](https://www.hedtags.org/hed-resources/hed-task/tasks/hedtsk_multiple_object_tracking.html), three targets among eight discs are visible for two seconds. All discs then move for four seconds, followed by four seconds to select the targets. Six rounds yield 18 possible hits. Accuracy is hits divided by 18, as a percentage. Motion uses a seeded simulation with 60 steps per second. Actual display cadence depends on hardware and load.

## Digit Symbol Substitution

The [symbol substitution task](https://www.hedtags.org/hed-resources/hed-task/tasks/hedtsk_symbol_substitution.html) uses a nine-item key. This 60-second version displays a symbol and asks for the corresponding digit. Only answered items count. The key changes with the seed. Keypad skill and screen size can affect performance.

## Word Recall

[Immediate verbal recall procedures](https://files.alz.washington.edu/documentation/uds3-np-c2t-instructions.pdf) informed the presentation rate and intrusion scoring. The app displays ten randomly sampled English words for two seconds each, including a brief blank, then allows 40 seconds to type responses. Scoring ignores case and punctuation. A correct word counts once and each extra-list response counts as an intrusion. Reading, typing, spelling and familiarity with the word pool affect results.

## Data quality

The app measures elapsed time with a monotonic clock. Onsets refer to requested UI changes, without a calibrated hardware measurement of pixel illumination or touch latency. A simulator can verify the workflow but cannot establish device timing accuracy. Results can vary with display refresh and input method.

Trials retain the prompt, expected response, recorded response, onset, available latency and flags. A response below 100 ms is marked as anticipatory. More than 20% flagged trials exclude the session from trends. Empty or entirely unanswered sessions are invalid. These conservative cutoffs are application rules. Practice sessions and interrupted runs remain available in raw history. A phase comparison uses arithmetic means and sample sizes. Percentage changes are shown in percentage points.
