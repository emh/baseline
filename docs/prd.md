# Baseline — Product requirements document

**Version 1.0**

**Implementation scope** — Start with Phase 1 in §16. Use §17 as the MVP acceptance checklist. Design the module boundaries for later phases without requiring their features in the first release.

## 1. Product vision

Baseline is a personal experimentation platform that helps individuals measure how changes in habits, behaviours, training and supplementation affect cognitive and physical performance.

Users establish a personal performance baseline, introduce interventions, periodically complete standardized assessments and analyze changes over time. The application supports longitudinal data collection and N-of-1 experimentation.

## 2. Core questions

- Does ten minutes of daily coordination training improve my spatial reasoning?
- Does creatine improve my working memory?
- Does meditation improve my sustained attention?
- How does sleep duration affect my reaction time?
- Does caffeine improve my performance or just my perception of it?
- Do improvements persist after I discontinue an intervention?
- Is my cognitive performance changing as I age?

## 3. Design principles

- **Personal comparison.** Users primarily compare themselves against their historical performance.
- **Scientific integrity.** Minimize practice effects, expectation bias and measurement inconsistencies.
- **Modularity.** Tests, behaviours, protocols and analysis methods are independently extensible.
- **Low friction.** Daily interaction should take minutes.
- **Longitudinal continuity.** Historical measurements remain useful across experiments and years.
- **Transparency.** Users can inspect raw measurements, calculations and experimental assumptions.
- **Privacy.** Users own their data.
- **Neutrality.** Avoid gamification that encourages users to optimize their test scores.

## 4. Core concepts

| Entity | Description |
|---|---|
| Test | A standardized assessment producing one or more measurements. |
| Battery | An ordered collection of tests administered together. |
| Behaviour | An activity, exposure or condition that can be recorded. |
| Protocol | A structured prescription for performing or modifying behaviours. |
| Experiment | A scheduled investigation of a protocol's effect on selected measurements. |
| Observation | A timestamped record of a measurement or behaviour. |

These entities exist independently. Users can track sleep without running an experiment, complete a test without starting a protocol, or reuse the same protocol across multiple experiments.

```mermaid
flowchart TD
    E["Experiment"] --> P["Protocol"]
    E --> B["Battery"]
    P --> H["Behaviours"]
    B --> T["Tests"]
    H --> O["Observations"]
    T --> O
    O --> A["Analysis"]
    E --> A
```

## 5. Primary application sections

### 5.1 Today

The default landing screen displays scheduled assessments, protocol activities, outstanding behaviour logs, active experiment progress, current phase and estimated time required.

Users can complete daily requirements directly from this screen. Performance results can be hidden during active experiments.

### 5.2 Assessments

- Browse tests by cognitive domain.
- Read test descriptions and methodology.
- Complete practice sessions.
- Run individual assessments.
- Create custom batteries.
- Schedule recurring assessments.
- Review historical measurements.

### 5.3 Behaviours

A configurable library of activities and exposures. Users can record individual occurrences, daily totals, durations, quantities and subjective ratings.

### 5.4 Experiments

Users can create, configure, run and review experiments. Each experiment includes a hypothesis, intervention, duration, measurement schedule and analysis plan.

### 5.5 Insights

A longitudinal analysis environment for exploring measurements, behaviours, relationships and experimental outcomes.

### 5.6 Settings

- Assessment preferences
- Measurement units
- Notifications
- Device management
- Data import and export
- Privacy and storage

## 6. Modular assessment system

Every assessment implements a common interface and declares its own configuration, presentation, measurement and scoring requirements.

### Initial test library

| Test | Domain | Primary measurements | Duration |
|---|---|---|---:|
| Psychomotor Vigilance | Sustained attention | Reaction time, lapses | 3 min |
| Go/No-Go | Inhibition | Commission and omission errors | 1 min |
| N-back | Working memory | Accuracy, sensitivity, response time | 2 min |
| Mental Rotation | Spatial reasoning | Accuracy, response time | 1 min |
| Multiple Object Tracking | Visual attention | Tracking accuracy | 1 min |
| Digit Symbol Substitution | Processing speed | Correct responses, errors | 1 min |
| Word Recall | Episodic memory | Correct recall, intrusions | 1 min |

Durations are initial design targets subject to reliability testing.

### Future test modules

- Stroop test
- Visual search
- Task switching
- Auditory reaction time
- Peripheral awareness
- Pattern recognition
- Arithmetic fluency
- Balance assessment using phone motion sensors
- Finger tapping speed
- Manual dexterity

### Test module requirements

Each test declares its unique identifier, version, name, description, domains, estimated duration, configuration schema, instructions, practice mode, stimulus generation, interaction requirements, raw measurements, derived metrics, data quality checks, known limitations and supporting research.

The following example illustrates the module interface. Verify timing and scoring parameters against the chosen test methodology before implementation.

```js
export default {
  id: 'pvt',
  version: '1.0.0',
  name: 'Psychomotor Vigilance',
  domains: ['attention', 'reaction-time'],

  config: {
    duration: 180,
    minInterval: 1000,
    maxInterval: 4000,
    lapseThreshold: 355
  },

  metrics: {
    medianRT: {
      label: 'Median reaction time',
      unit: 'ms',
      direction: 'lower'
    },
    lapses: {
      label: 'Attentional lapses',
      unit: 'count',
      direction: 'lower'
    }
  },

  createSession(context) {},
  render(container, session) {},
  score(trials, config) {},
  validate(trials, context) {},
  destroy() {}
}
```

Adding a new test should require implementing and registering a module without modifying the experiment engine, scheduling system or analytics interface.

## 7. Assessment batteries

Batteries are reusable configurations of test modules.

| Default battery | Frequency | Duration |
|---|---|---:|
| Daily Check | Daily | 3 min |
| Cognitive Benchmark | 2–3 times weekly | 10 min |
| Extended Benchmark | Monthly | 20–30 min |
| Visual Performance | Configurable | 5 min |
| Executive Function | Configurable | 5 min |

The battery engine supports fixed and randomized ordering, configurable test parameters, rest intervals, shared session context, delayed assessments, multi-stage tests, practice sessions and scored sessions.

For example, a memory test can present words at the beginning of a battery and request recall after several intervening assessments.

## 8. Modular behaviour tracking

Behaviours are defined through configurable schemas. Most new behaviours should require no programming.

Supported field types include Boolean, integer, decimal, duration, time, rating scale, single selection, multiple selection, free text and repeated events.

### Initial behaviour library

| Category | Behaviour | Measurements |
|---|---|---|
| Sleep | Nightly sleep | Duration, quality, interruptions |
| Nutrition | Caffeine | Quantity, time |
| Nutrition | Alcohol | Quantity, time |
| Nutrition | Fasting | Start, end, duration |
| Supplements | Creatine | Quantity, time |
| Exercise | Strength training | Duration, intensity |
| Exercise | Aerobic training | Duration, heart rate zone |
| Coordination | Tennis ball drills | Duration, difficulty, repetitions |
| Balance | Single-leg standing | Duration, surface, footwear |
| Mindfulness | Meditation | Duration, technique |
| Subjective | Mental clarity | Rating |
| Subjective | Energy | Rating |
| Subjective | Stress | Rating |

### Example behaviour definition

```js
export default {
  id: 'tennis-ball-drills',
  version: '1.0.0',
  name: 'Tennis Ball Drills',
  category: 'coordination',

  fields: [
    {
      id: 'duration',
      type: 'duration',
      unit: 'minutes'
    },
    {
      id: 'barefoot',
      type: 'boolean'
    },
    {
      id: 'stance',
      type: 'select',
      options: ['both-feet', 'single-leg', 'alternating']
    },
    {
      id: 'drops',
      type: 'integer'
    },
    {
      id: 'difficulty',
      type: 'rating',
      min: 1,
      max: 10
    }
  ]
}
```

Users can also create custom behaviours through the UI using a simple form builder.

## 9. Protocols

A protocol defines a repeatable set of behavioural instructions. It can contain multiple behaviours, schedules, progression rules and adherence requirements. Users can perform protocols independently of experiments.

### Example protocol — Visual-motor coordination training

| Parameter | Value |
|---|---|
| Duration | 30 days |
| Frequency | Daily |
| Session length | 10 minutes |
| Equipment | Tennis ball |
| Activity 1 | Alternating hand catches, 3 min |
| Activity 2 | Wall rebounds, 3 min |
| Activity 3 | Single-leg catching, 4 min |
| Tracking | Completion, drops, difficulty |

### Protocol capabilities

- Fixed schedules
- Progressive difficulty
- Multiple activities per session
- Timed activities
- Rest days
- Conditional progression
- Adherence tracking
- Custom instructions
- Reusable templates

## 10. Experiment designer

A guided wizard allows users to define an experiment before beginning it.

### Step 1 — Hypothesis

> Ten minutes of daily tennis ball coordination training will improve my visual attention and spatial processing.

### Step 2 — Select protocol

Choose an existing protocol or create a new one.

### Step 3 — Select experimental design

| Design | Intended use |
|---|---|
| A → B | Baseline followed by intervention |
| A → B → A | Baseline, intervention and withdrawal |
| A → B → A → B | Repeated introduction and withdrawal |
| Randomized crossover | Comparing reversible interventions |
| Blinded crossover | Placebo-controlled comparisons |
| Observational | Exploring naturally occurring behaviours |

Explain the limitations of each design, particularly when an intervention produces lasting changes.

### Step 4 — Define phases

| Phase | Duration | Activity |
|---|---:|---|
| Familiarization | 7 days | Practice assessments |
| Baseline | 14 days | Normal routine |
| Intervention | 30 days | Daily coordination protocol |
| Retention | 14 days | Discontinue protocol and continue assessments |

### Step 5 — Select outcomes

Users designate primary, secondary and exploratory outcomes.

- **Primary** — Multiple object tracking accuracy
- **Secondary** — Mental rotation accuracy and reaction time
- **Exploratory** — Working memory and verbal recall

### Step 6 — Define success criteria

Users specify the smallest improvement they would consider worthwhile. Example criteria include a five-percentage-point increase in tracking accuracy, a 15 ms reduction in median reaction time or improvement sustained throughout the retention phase.

### Step 7 — Configure controls

- Time-of-day restrictions
- Device consistency
- Behaviour tracking requirements
- Assessment frequency
- Blinding
- Washout periods where appropriate
- Minimum adherence
- Data exclusion rules

### Step 8 — Start experiment

Save an immutable snapshot of the experiment definition. Record subsequent modifications so the original hypothesis and analysis plan remain visible.

## 11. Analytics

The analytics system operates independently of individual test implementations.

### 11.1 Longitudinal performance

For every metric, display individual observations, rolling averages, historical baseline, variability, trend, experiment phase overlays, intervention markers, missing observations and excluded observations.

Users can zoom between days, weeks, months and years.

### 11.2 Experiment results

The following report uses illustrative data. Positive standardized change indicates improvement.

| Measurement | Baseline | Intervention | Change | Standardized change |
|---|---:|---:|---:|---:|
| Reaction time | 254 ms | 241 ms | −13 ms | 0.42 |
| Object tracking | 68% | 84% | +16 pp | 1.12 |
| Mental rotation | 74% | 79% | +5 pp | 0.31 |
| Working memory | 82% | 83% | +1 pp | 0.06 |

Additional analysis should include uncertainty intervals, baseline trends, practice effects, adherence, retention, potential confounding variables and sensitivity to excluded observations.

Distinguish between meaningful improvement, negligible change, deterioration and insufficient evidence.

### 11.3 Relationship explorer

Users can select any two compatible measurements and explore their relationship.

- Sleep duration vs. reaction time
- Caffeine consumption vs. working memory
- Previous-day exercise vs. mental clarity
- Alcohol consumption vs. next-day vigilance
- Meditation frequency vs. inhibition

Support lagged relationships, filtering, scatterplots, distributions and trend lines. Clearly distinguish exploratory correlations from experimental evidence.

### 11.4 Subjective versus objective performance

Before completing an assessment, users can predict their performance and rate their perceived mental state. Over time, the application can reveal how accurately users assess their own abilities.

## 12. Measurement integrity

The application must meet the following requirements.

- Generate fresh, reproducible stimuli using stored random seeds.
- Maintain comparable difficulty across sessions.
- Record individual trial data.
- Record test configuration and version.
- Use high-resolution timing.
- Record device, input method and display characteristics where available.
- Detect interruptions and focus loss.
- Flag implausible responses.
- Preserve incomplete and invalid sessions with quality flags.
- Separate practice sessions from scored sessions.
- Avoid exposing scores when results are intentionally blinded.
- Prevent incompatible test versions from being silently combined.

Tests should have explicit validation statuses. Experimental browser implementations should never be presented as clinically validated without supporting evidence.

## 13. Technical architecture

Build the application around a small, general-purpose experiment engine with independently registered modules.

```mermaid
flowchart TD
    UI["Application UI"] --> Core["Experiment Engine"]
    Core --> Schedule["Scheduler"]
    Core --> Registry["Module Registry"]
    Core --> Store["Observation Store"]
    Registry --> Tests["Test Modules"]
    Registry --> Behaviours["Behaviour Schemas"]
    Registry --> Protocols["Protocol Definitions"]
    Registry --> Analysis["Analysis Modules"]
    Tests --> Store
    Behaviours --> Store
    Store --> Analysis
    Analysis --> UI
```

### Recommended technology

- Vanilla JavaScript with ES6 modules
- HTML and CSS
- Canvas for precision-based visual assessments
- IndexedDB for local persistence
- Web Workers for computationally intensive analysis
- Progressive Web App support
- JSON for portable definitions
- CSV and JSON for data export
- No mandatory backend or external dependencies

### Core architectural rule

**The application should have no hardcoded knowledge of individual tests, behaviours or protocols outside their respective modules.**

A future finger-tapping assessment should automatically become available in the battery editor, experiment designer, scheduler, results dashboard and relationship explorer once registered.

## 14. Data model

All measurements share a common observation format.

```json
{
  "id": "obs_001",
  "timestamp": "2026-12-23T16:00:00Z",
  "source": "test",
  "module": "pvt",
  "version": "1.0.0",
  "sessionId": "session_042",
  "metric": "medianRT",
  "value": 247,
  "unit": "ms",
  "experimentId": "exp_003",
  "phase": "baseline",
  "quality": "valid"
}
```

Behaviour observations use the same underlying structure. Experiment and phase references are optional for independent observations.

Store raw trials, session metadata, protocol definitions and experiment configurations separately and link them through identifiers. This allows historical data to be reanalyzed when new statistical methods become available.

## 15. Visual design

A restrained, information-dense interface inspired by scientific instruments and Edward Tufte's approach to information design.

- Neutral light and dark themes
- Monochromatic application interface
- Colour reserved primarily for data visualization
- Compact typography
- High-density charts
- Minimal decorative elements
- Consistent scales and units
- Responsive desktop and mobile layouts
- Distraction-free, full-screen assessment mode

Avoid points, badges, leaderboards, streak pressure and arbitrary cognitive scores.

## 16. Development roadmap

### Phase 1 — Core measurement platform

- Modular test engine
- Seven initial cognitive assessments
- Custom battery builder
- Configurable behaviour tracking
- Protocol builder
- Basic baseline/intervention/retention experiments
- Scheduling
- Longitudinal charts
- Local persistence
- Data export

### Phase 2 — Experimental rigor

- Randomized crossover experiments
- Blinded condition management
- Statistical analysis modules
- Practice-effect estimation
- Measurement reliability estimates
- Automated experiment reports
- Relationship explorer
- Subjective performance calibration

### Phase 3 — Extended capabilities

- Physical performance assessments
- Motion sensor integration
- Apple Health integration through a native companion
- Wearable data imports
- Custom module imports
- Shareable experiment templates
- Encrypted cross-device synchronization

## 17. MVP acceptance criteria

The MVP is complete when the following checks pass.

- [ ] 1. Establish a personal cognitive baseline.
- [ ] 2. Create a custom behaviour without writing code.
- [ ] 3. Define a 30-day intervention protocol.
- [ ] 4. Select assessment batteries and primary outcomes.
- [ ] 5. Schedule and complete experimental phases.
- [ ] 6. Record adherence and potential confounding variables.
- [ ] 7. Compare performance before, during and after an intervention.
- [ ] 8. Inspect and export raw data.
- [ ] 9. Continue collecting measurements after an experiment ends.
- [ ] 10. Add a new test module without modifying the application core.

## Long-term architectural principle

Treat **time-series observations as the fundamental asset of the application**. Experiments provide temporary structure for interpreting observations. Tests generate measurements, protocols guide behaviour and analytics help users interpret the results. Preserve the underlying observations so users can investigate questions years later that they never anticipated when they started collecting data.
