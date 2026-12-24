# Baseline

[Play the daily web challenge](https://emh.io/baseline/) or see [web setup and deployment](web/README.md). The daily game and iPhone training app keep separate histories.

## Baseline for iPhone

Baseline implements the Phase 1 measurement platform in [the PRD](docs/prd.md) as a native SwiftUI app. It targets iOS 18 and newer, uses Swift Charts and Foundation, and has no third-party dependencies or server.

## Run

1. Open `Baseline.xcodeproj` in Xcode and select the shared **Baseline** scheme.
2. Choose an iPhone simulator and press ⌘R. For a physical phone, select your development team in Signing & Capabilities and use a unique bundle identifier if required.
3. Press ⌘U to run the logic and UI tests. The UI tests use the Debug-only `--in-memory` launch argument to keep fixture data separate from personal records.

## First measurement

- **Today** starts with a three-minute Daily Check and three editable check-ins. Use the info button for practice. Choose a date to inspect other days or backfill a log. Assessments always record the actual session time.
- **Tests** lists the seven assessments, methods and history. Use + to build a battery. Add tests in order, reorder them, set rest time or randomize. Schedule an individual test or battery at an interval in calendar days. Scheduled items appear in Today. There are no push or local notification reminders.
- **Log** lets you add repeated entries, create custom field definitions, and manage daily behaviours. The record timestamp determines the day and phase. Time fields describe events within a record.
- **Experiments** lets you build a protocol and either schedule it independently or use it in a study. Define the hypothesis, select batteries, primary measures and daily controls, then choose a start date and phase lengths. The intervention lasts as long as the protocol. Continue assessments during retention. Baseline supports one experiment at a time, with independent logs and tests throughout.
- **Insights** shows individual observations, seven-reading averages, variability, and phase comparisons. Open raw data for per-trial timings, responses and settings. Use the export button or Today → Settings to save files.

## Interpretation

The tests are experimental adaptations for personal comparisons. They have no clinical validation. [Methods and sources](docs/methods.md) describe the timing, scores and limitations. Use the same device and setting across phases. A change between phases alone cannot establish cause and effect.

An experiment saves its plan at creation. Its interval takes precedence over a standalone schedule for the same battery. The standalone schedule resumes after the experiment. Stopping early keeps the original plan and records the stop time. Valid scored readings of the chosen module, version and metric during the study count toward the phase mean, including extra runs. Practice, incomplete, invalid and flagged runs stay separate. When scores are hidden, test details and charts withhold results and file export pauses until the study ends.

## Storage

The app keeps a versioned library and one JSON file per test session in its Application Support directory. Writes use atomic replacement and iOS file protection. A serial queue checkpoints individual trials. A test interrupted by focus loss ends immediately. The next launch retains unfinished sessions as incomplete. Device backups may include these files.

The JSON export contains definitions, schedules, experiment snapshots, log entries, observations, sessions, random seeds, configurations and raw trials. The CSV exports separate observations and trials with common session IDs. Times are in UTC in exports. A text field that could be interpreted as a spreadsheet formula gets a leading apostrophe in CSV. Use JSON for unchanged text. Keep exports private. There is no import or cross-device sync in this version.

## Adding a test

Define a `Module` beside the other files in `Baseline/Assessments`. Provide a stable identifier, version, instructions, method reference, configuration for practice and scored sessions, metrics, scoring closure and SwiftUI presentation. Use the recorder's seed and elapsed clock, record each trial, then finish the session. Register the descriptor once in `Registry.modules`. The library, battery editor, schedule, experiment outcomes, history, export and charts consume these definitions generically. Bump the version if a change affects comparability. Existing experiments preserve their selected versions.

## Scope

The current release uses fixed baseline, intervention and retention phases and descriptive comparisons. Randomized crossovers, blinded condition assignment, statistical inference, relationship analysis, HealthKit, sensor tests and cloud sync are outside Phase 1.
