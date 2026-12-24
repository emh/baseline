import Foundation
import Testing
import SwiftUI
@testable import Baseline

@MainActor
struct PlatformTests {
    let start = Date.now.day
    var study: Experiment {
        let routine = Routine(name: "Quiet time", days: 30, activities: [Activity(behaviour: "meditation", minutes: 10)])
        return Experiment(name: "Attention", hypothesis: "Fewer lapses", routine: routine, batteries: [Registry.batteries[0].snapshot],
                          outcomes: Module.vigilance.outcomes, controls: ["stress"], start: start, interval: 3)
    }

    @Test func scheduleAndPhaseBoundaries() {
        var library = Library()
        library.experiments = [study]
        let e = library.experiments[0]
        #expect(e.phase(on: start.adding(days: -1)) == nil)
        #expect(e.phase(on: start) == .baseline)
        #expect(e.phase(on: start.adding(days: 13)) == .baseline)
        #expect(e.phase(on: start.adding(days: 14)) == .intervention)
        #expect(e.phase(on: start.adding(days: 43)) == .intervention)
        #expect(e.phase(on: start.adding(days: 44)) == .retention)
        #expect(e.phase(on: start.adding(days: 57)) == .retention)
        #expect(e.phase(on: start.adding(days: 58)) == nil)
        #expect(library.due(on: start).count == 1)
        #expect(library.due(on: start.adding(days: 1)).isEmpty)
        #expect(library.due(on: start.adding(days: 3)).count == 1)
        #expect(library.due(on: e.end).count == 1)
        #expect(library.activities(on: start).isEmpty)
        #expect(library.activities(on: start.adding(days: 14)).count == 1)
        #expect(library.activities(on: start.adding(days: 44)).isEmpty)
        #expect(library.checkIns(on: start).contains { $0.id == "stress" })
        #expect(library.checkIns(on: e.end).count == Behaviour.defaults.count)
        #expect(library.context(on: e.end) == Context())
        #expect(e.routine.planned == 30)
    }

    @Test func studySnapshotsAndOverlap() {
        var library = Library()
        let e = study
        library.experiments = [e]
        library.batteries[0].tests.removeAll()
        #expect(library.experiments[0].batteries[0].tests.count == 1)
        var later = study
        later.start = e.end
        #expect(!e.overlaps(later))
        later.start = e.end.adding(days: -1)
        #expect(e.overlaps(later))
        library.experiments[0].stopped = start.addingTimeInterval(100)
        #expect(library.experiment(on: start.addingTimeInterval(101)) == nil)
    }

    @Test func adherenceEditingAndSkippedActivities() throws {
        var library = Library()
        library.experiments = [study]
        let day = start.adding(days: 15)
        let request = try #require(library.activities(on: day).first)
        let context = library.context(on: day)
        let log = request.makeEntry(context: context, values: ["duration": "10"], notes: "quiet", skipped: false)
        library.upsert(log)
        #expect(log.observations.map(\.value) == [10, 100])
        #expect(log.observations.allSatisfy { $0.context.phase == .intervention })
        let edit = try #require(library.activities(on: day).first)
        #expect(edit.entry?.id == log.id)
        library.upsert(edit.makeEntry(context: context, values: [:], notes: "missed", skipped: true))
        #expect(library.entries.count == 1)
        #expect(library.entries[0].observations.count == 1)
        #expect(library.entries[0].observations.first?.value == 0)
    }

    @Test func customBehaviourAndRepeatedLogs() throws {
        var library = Library()
        let fields = [Field("Km", .decimal, "km"), Field("Indoors", .yesNo), Field("Notes", .text)]
        let b = Behaviour(name: "Walking", category: "Custom", symbol: "figure.walk", fields: fields)
        library.behaviours.append(b)
        for _ in 0..<2 {
            let request = LogRequest(behaviour: b)
            library.upsert(request.makeEntry(context: Context(), values: ["km": "2,5", "indoors": "Yes", "notes": "ok"],
                                             notes: "", skipped: false))
        }
        #expect(library.entries.count == 2)
        #expect(library.entries[0].observations.map(\.value) == [2.5, 1, nil])
        #expect(Field("Count", .integer).number("1.1") == nil)
        #expect(Field("Time", .duration).number("-4") == nil)
        #expect(Field().number("inf") == nil)
        #expect(Field().number("nan") == nil)
    }

    @Test func trendFilteringAndRollingMean() throws {
        let e = study
        var readings = (1...8).map { i in
            Measurement(timestamp: start.adding(days: i), source: .test, sessionID: UUID(), outcome: e.outcomes[0],
                        value: Double(i), context: Context(experiment: e.id, phase: .baseline))
        }
        readings[0].practice = true
        let series = Series(points: readings)
        #expect(series.mean == 5)
        #expect(series.rolling.map(\.average) == [5])
        #expect(series.phase(.retention).values.isEmpty)
        readings[7].quality = .invalid
        #expect(Series(points: readings).values.count == 6)
        #expect(Series(points: readings).rolling.isEmpty)
    }

    private func run(_ store: Store, practice: Bool = false, module: Module = .symbols) -> Recorder {
        Recorder(module: module, store: store, practice: practice, group: UUID(), battery: module.solo,
                 order: [module.id], context: store.library.context(on: Date()))
    }

    @Test func excludedSessionsAndCompletion() {
        let store = Store(root: nil)
        let good = Trial(stimulus: "key", expected: "1", response: "1", latencyMS: 200)
        let practice = run(store, practice: true)
        practice.record(good, onset: 0)
        practice.finish()
        #expect(!store.completed(Module.symbols.solo, on: Date()))
        let incomplete = run(store)
        incomplete.record(good, onset: 0)
        incomplete.finish(interruption: "Lost focus")
        incomplete.finish()
        #expect(store.sessions.count == 2)
        #expect(store.sessions[0].quality == .incomplete)
        #expect(store.sessions[0].trials.count == 1)
        let invalid = run(store)
        invalid.finish()
        #expect(store.sessions[0].quality == .invalid)
        let flagged = run(store)
        flagged.record(Trial(stimulus: "a", expected: "1", response: "1", latencyMS: 30), onset: 0)
        flagged.finish()
        #expect(store.sessions[0].quality == .flagged)
        #expect(store.visible.filter(\.included).isEmpty)
        let scored = run(store)
        scored.record(good, onset: 0)
        scored.finish()
        #expect(store.completed(Module.symbols.solo, on: Date()))
        #expect(store.visible.filter(\.included).count == 2)
    }

    @Test func hiddenResults() {
        let store = Store(root: nil)
        var e = study
        e.hideResults = true
        store.update { $0.experiments.append(e) }
        let scored = run(store)
        scored.record(Trial(stimulus: "a", expected: "1", response: "1", latencyMS: 300), onset: 0)
        scored.finish()
        #expect(store.visible.isEmpty)
        #expect(store.archive.observations.count == 2)
        store.update { $0.experiments[0].stopped = Date() }
        #expect(store.visible.count == 2)
    }

    @Test func persistenceAndExports() throws {
        let url = URL.temporaryDirectory.appending(path: UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: url) }
        let store = Store(root: url)
        #expect(store.update { $0.experiments = [study] })
        let scored = run(store)
        scored.record(Trial(stimulus: "example,\"test\"", expected: "1", response: "1", latencyMS: 213), onset: 0)
        scored.finish()
        let restored = Store(root: url)
        #expect(restored.library.experiments.first?.name == "Attention")
        #expect(restored.sessions.first?.seed == scored.seed)
        let archive = restored.archive
        let json = try ExportKind.archive.data(archive)
        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .iso8601
        #expect(try decoder.decode(Archive.self, from: json).sessions.first?.trials.first?.latencyMS == 213)
        let trials = String(decoding: try ExportKind.trials.data(archive), as: UTF8.self)
        #expect(trials.contains("\"example,\"\"test\"\"\""))
        let table = String(decoding: try ExportKind.observations.data(archive), as: UTF8.self)
        #expect(table.contains("\"Baseline\""))
        #expect(table.contains("\"correct\""))
    }

    @Test func newModuleUsesCommonRecorder() {
        let module = Module(id: "sample", name: "Sample", domain: "Motor", symbol: "hand.tap", seconds: 1,
                            instructions: "Tap", method: "Count taps", reference: "", metrics: [Metric("taps", "Taps")],
                            settings: { _ in ["seconds": 1] }, score: { ["taps": Double($0.count)] }, present: { _ in AnyView(EmptyView()) })
        let store = Store(root: nil)
        let scored = run(store, module: module)
        scored.record(Trial(stimulus: "tap", expected: "tap", response: "tap"), onset: 0)
        scored.finish()
        #expect(store.visible.first?.outcome.module == "sample")
        #expect(store.visible.first?.value == 1)
    }
}
