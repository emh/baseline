import SwiftUI
import Charts

extension Phase {
    var color: Color {
        switch self {
        case .baseline: .secondary
        case .intervention: .signal
        case .retention: .indigo
        }
    }
}

struct PhaseBar: View {
    let lengths: [Int]
    var day: Int?
    var body: some View {
        VStack(spacing: 10) {
            GeometryReader { geo in
                let unit = (geo.size.width - 8) / CGFloat(lengths.reduce(0,+))
                HStack(spacing: 4) {
                    ForEach(Array(Phase.allCases.enumerated()), id: \.offset) { i, phase in
                        Capsule().fill(phase.color.opacity(0.75)).frame(width: unit * CGFloat(lengths[i]), height: 6)
                    }
                }
                if let day {
                    Circle().fill(.primary).frame(width: 12, height: 12)
                        .position(x: geo.size.width * CGFloat(day) / CGFloat(lengths.reduce(0,+)), y: 3)
                }
            }.frame(height: 6)
            HStack {
                ForEach(Phase.allCases) { phase in
                    if phase != .baseline { Spacer() }
                    HStack(spacing: 4) {
                        Circle().fill(phase.color).frame(width: 6, height: 6)
                        Text(phase.rawValue).font(.caption)
                    }
                }
            }
        }
    }
}

struct Series {
    let points: [Measurement]
    var values: [Double] { points.filter(\.included).compactMap(\.value) }
    var mean: Double? { values.mean }
    var deviation: Double? {
        let numbers = values
        guard let mean = numbers.mean, numbers.count > 1 else { return nil }
        return sqrt(numbers.map { pow($0 - mean, 2) }.reduce(0, +) / Double(numbers.count - 1))
    }
    func phase(_ phase: Phase) -> Series {
        Series(points: points.filter { $0.context.phase == phase })
    }
    var rolling: [(date: Date, average: Double)] {
        let valid = points.filter(\.included)
        return valid.indices.compactMap { i in
            guard i >= 6, let mean = valid[(i-6)...i].compactMap(\.value).mean else { return nil }
            return (valid[i].timestamp, mean)
        }
    }
}

struct InsightsView: View {
    @Environment(Store.self) private var store
    @State private var selected: Outcome?
    @State private var days = 30
    @State private var exporting = false
    var body: some View {
        let observations = store.visible.filter { !$0.practice && $0.value != nil }
        let metrics = Set(observations.map(\.outcome)).sorted { ($0.name, $0.metric.label, $0.version) < ($1.name, $1.metric.label, $1.version) }
        Page {
            PageTitle("Insights") {
                Button { exporting = true } label: { RoundIcon(symbol: "square.and.arrow.up", name: "Export data") }
            }
            if let metric = selected.flatMap({ metrics.contains($0) ? $0 : nil }) ?? metrics.first {
                VStack(alignment: .leading, spacing: 14) {
                    Menu {
                        ForEach(metrics) { outcome in
                            Button("\(outcome.name) · \(outcome.metric.label) · v\(outcome.version)") { selected = outcome }
                        }
                    } label: {
                        HStack {
                            VStack(alignment: .leading, spacing: 3) {
                                Text(metric.metric.label).font(.title3.weight(.semibold))
                                Text("\(metric.name) · v\(metric.version)").foregroundStyle(.secondary).font(.subheadline)
                            }
                            Spacer()
                            Image(systemName: "chevron.up.chevron.down")
                        }
                    }
                    Picker("Period", selection: $days) {
                        Text("7D").tag(7)
                        Text("30D").tag(30)
                        Text("90D").tag(90)
                        Text("1Y").tag(365)
                        Text("All").tag(0)
                    }.pickerStyle(.segmented)
                    let data = observations.filter { $0.outcome == metric && (days == 0 || $0.timestamp >= Date.now.day.adding(days: 1-days)) }
                    SeriesChart(metric: metric.metric, series: Series(points: data))
                }
            } else {
                InlineNote(symbol: "chart.xyaxis.line", title: "Your first measurement", text: "Complete a scored assessment or log a numeric behaviour to start a chart. Practice and hidden results stay out of trends.")
            }
            NavigationLink { History() } label: {
                Panel { ItemRow(symbol: "doc.text.magnifyingglass", title: "Inspect raw data", subtitle: "\(store.sessions.count) sessions · \(store.library.entries.count) entries") }
            }.buttonStyle(.plain)
            if !store.library.experiments.isEmpty {
                VStack(spacing: 12) {
                    SectionTitle("Phase comparisons")
                    Rows(store.library.experiments) { study in
                        NavigationLink { ExperimentDetail(id: study.id) } label: {
                            ItemRow(symbol: "flask", title: study.name, subtitle: study.status(on: Date()))
                        }
                    }
                }
            }
        }.sheet(isPresented: $exporting) { NavigationStack { ExportView() } }
    }
}

struct SeriesChart: View {
    let metric: Metric
    let series: Series
    private var reference: Double? {
        series.phase(.baseline).mean ?? Array(series.values.prefix(7)).mean
    }
    var body: some View {
        Panel {
            VStack(alignment: .leading, spacing: 15) {
                if let last = series.values.last {
                    Text("LATEST").font(.caption.monospaced()).foregroundStyle(.secondary)
                    Text(metric.format(last)).font(.largeTitle.weight(.semibold)).monospacedDigit()
                    Chart {
                        ForEach(series.points) { p in
                            if let value = p.value {
                                PointMark(x: .value("Recorded", p.timestamp), y: .value(metric.label, value))
                                    .foregroundStyle(p.included ? (p.context.phase?.color ?? Color.signal) : Color.orange)
                                    .symbolSize(34)
                            }
                        }
                        ForEach(series.rolling, id: \.date) { p in
                            LineMark(x: .value("Recorded", p.date), y: .value("Seven-reading mean", p.average))
                                .foregroundStyle(Color.primary).lineStyle(StrokeStyle(lineWidth: 1.5))
                        }
                        if let reference {
                            RuleMark(y: .value("Reference", reference)).foregroundStyle(.secondary)
                                .lineStyle(StrokeStyle(lineWidth: 1, dash: [4, 4]))
                        }
                    }.chartYScale(domain: .automatic(includesZero: false)).frame(height: 180)
                    if series.points.contains(where: { $0.context.phase != nil }) {
                        HStack {
                            ForEach(Phase.allCases) { phase in
                                Circle().fill(phase.color).frame(width: 6, height: 6)
                                Text(phase.rawValue).font(.caption2)
                            }
                        }
                    }
                    Divider()
                    LabeledContent("Mean · \(series.values.count) readings", value: series.mean.map(metric.format) ?? "—")
                    LabeledContent("Standard deviation", value: series.deviation.map(metric.format) ?? "—")
                    LabeledContent(series.phase(.baseline).mean == nil ? "First readings · up to 7" : "Baseline mean",
                                   value: reference.map(metric.format) ?? "—")
                    Text("Dashed line shows the reference for this period. The solid line starts at seven readings and averages the last seven.")
                        .font(.caption).foregroundStyle(.secondary)
                } else { Text("No valid readings in this period.").foregroundStyle(.secondary) }
                let excluded = series.points.filter { !$0.included }.count
                if excluded > 0 { Text("\(excluded) excluded readings in orange").font(.caption) }
            }.font(.subheadline).monospacedDigit().padding(18)
        }
    }
}

struct ExperimentDetail: View {
    @Environment(Store.self) private var store
    let id: UUID
    @State private var stopping = false
    var body: some View {
        List {
            if let study = store.library.experiments.first(where: { $0.id == id }) {
                Section(study.status(on: Date())) {
                    Text(study.name).font(.title2.bold())
                    Text(study.hypothesis)
                    PhaseBar(lengths: [study.baseline, study.routine.days, study.retention],
                             day: study.phase(on: .now) == nil ? nil : study.start.days(to: Date()))
                    LabeledContent("Baseline", value: date(study.start))
                    LabeledContent("Intervention", value: date(study.start.adding(days: study.baseline)))
                    LabeledContent("Retention", value: date(study.end.adding(days: -study.retention)))
                    LabeledContent(study.stopped == nil ? "Last day" : "Stopped", value: date(study.stopped ?? study.end.adding(days: -1)))
                }
                Section("Plan") {
                    NavigationLink(study.routine.name) { RoutineDetail(routine: study.routine) }
                    Text(study.batteries.map(\.name).joined(separator: ", "))
                    LabeledContent("Assessments", value: study.interval == 1 ? "Daily" : "Every \(study.interval) days")
                    if !study.target.isEmpty { LabeledContent("Target", value: study.target) }
                    if !study.controls.isEmpty {
                        LabeledContent("Daily controls", value: study.controls.compactMap { store.library.behaviour($0)?.name }.joined(separator: ", "))
                    }
                }
                let entries = store.library.entries.filter { $0.plan == id }
                Section("Adherence") {
                    LabeledContent("Completed / planned", value: "\(entries.filter { $0.completed == true }.count) / \(study.routine.planned)")
                    LabeledContent("Skipped", value: "\(entries.filter { $0.completed == false }.count)")
                }
                ForEach(study.outcomes) { outcome in
                    Section(outcome.name + " · " + outcome.metric.label) {
                        if study.hideResults && study.phase(on: .now) != nil {
                            Label("Hidden until the experiment ends", systemImage: "eye.slash")
                        } else {
                            let values = store.visible.filter { $0.context.experiment == id && $0.outcome == outcome && $0.included }
                            Comparison(metric: outcome.metric, series: Series(points: values))
                        }
                    }
                }
                Section {
                    Text("Means use valid scored readings for this version, including extra sessions during the study. Differences are descriptive. Practice and other changes can affect the result.")
                        .font(.footnote).foregroundStyle(.secondary)
                    if study.stopped == nil && study.end > Date.now {
                        Button("Stop experiment", role: .destructive) { stopping = true }
                    }
                }
            }
        }
        .navigationTitle("Experiment").navigationBarTitleDisplayMode(.inline)
        .confirmationDialog("End the schedule and reveal results? Your plan and data will be kept.", isPresented: $stopping, titleVisibility: .visible) {
            Button("Stop experiment", role: .destructive) {
                store.update { lib in
                    if let i = lib.experiments.firstIndex(where: { $0.id == id }) { lib.experiments[i].stopped = Date() }
                }
            }
        }
    }
    private func date(_ date: Date) -> String { date.formatted(date: .abbreviated, time: .omitted) }
}

private struct Comparison: View {
    let metric: Metric
    let series: Series
    var body: some View {
        ForEach(Phase.allCases) { phase in
            let sample = series.phase(phase)
            HStack {
                Circle().fill(phase.color).frame(width: 7, height: 7)
                Text(phase.rawValue)
                Spacer()
                VStack(alignment: .trailing) {
                    Text(sample.mean.map(metric.format) ?? "—").font(.body.weight(.medium))
                    Text("n = \(sample.values.count)").font(.caption).foregroundStyle(.secondary)
                    if phase != .baseline, let base = series.phase(.baseline).mean, let mean = sample.mean {
                        let delta = mean - base
                        Text((delta > 0 ? "+" : "") + (metric.unit == "%" ? delta.display + " pp" : metric.format(delta)) + " vs baseline")
                            .font(.caption)
                    }
                }.monospacedDigit()
            }
        }
    }
}
