import Testing
import Foundation
import SwiftUI
@testable import Baseline

struct AssessmentTests {
    @Test func completeRegistry() {
        #expect(Registry.modules.count == 7)
        #expect(Set(Registry.modules.map(\.id)).count == Registry.modules.count)
        for module in Registry.modules {
            #expect(module.settings(false)["seconds"] == Double(module.seconds))
            #expect(module.settings(true)["seconds"]! < Double(module.seconds))
            #expect(!module.metrics.isEmpty)
            #expect(module.solo.current)
            #expect(module.reference.hasPrefix("https://"))
        }
        #expect(Registry.batteries.allSatisfy { $0.current })
        var previous = Registry.batteries[0].snapshot
        previous.versions[previous.tests[0]] = "0.5.0"
        #expect(!previous.current)
    }

    @Test func vigilanceThresholdsAndFalseStarts() {
        let trials = [99.0, 100, 250, 355, 430].map { Trial(stimulus: "target", expected: "tap", response: "tap", latencyMS: $0) } +
        [Trial(stimulus: "timeout", expected: "tap"), Trial(stimulus: "early", expected: "withhold", response: "tap", latencyMS: 200)]
        #expect(Module.vigilance.score(trials) == ["medianRT": 302.5, "falseStarts": 2, "lapses": 3])
    }

    @Test func goNoGoBalanceAndScoring() {
        let cues = Cue.series(seed: 5, count: 60, memory: false)
        #expect(cues.filter(\.tap).count == 48)
        let trials = [Trial(stimulus: "○", expected: "tap"), Trial(stimulus: "×", expected: "withhold", response: "tap"),
                      Trial(stimulus: "×", expected: "withhold")]
        #expect(Module.goNoGo.score(trials) == ["commission": 1, "omission": 1])
    }

    @Test func seededMemoryTrialsAndSensitivity() {
        let cues = Cue.series(seed: 15, count: 40, memory: true)
        #expect(cues.filter(\.tap).count == 12)
        #expect(cues.map(\.symbol) == Cue.series(seed: 15, count: 40, memory: true).map(\.symbol))
        #expect(cues.map(\.symbol) != Cue.series(seed: 16, count: 40, memory: true).map(\.symbol))
        for i in 2..<40 { #expect(cues[i].tap == (cues[i].symbol == cues[i-2].symbol)) }
        let trials = cues.map {
            Trial(stimulus: $0.symbol, expected: $0.tap ? "tap" : "withhold", response: $0.tap ? "tap" : nil, latencyMS: $0.tap ? 463 : nil)
        }
        let scores = Module.nBack.score(trials)
        #expect(scores["accuracy"] == 100)
        #expect(scores["medianRT"] == 463)
        #expect((scores["sensitivity"] ?? 0) > 3.5)
        #expect(scores["sensitivity"]?.isFinite == true)
    }

    @Test func trackingDeterminismAndPartialCredit() {
        let a = Trajectory(seed: 125), b = Trajectory(seed: 125)
        #expect(a.frames == b.frames)
        #expect(a.targets == b.targets)
        #expect(a.targets.count == 3)
        #expect(a.frames.count == 241)
        #expect(a.frames.flatMap { $0 }.allSatisfy { (0...1).contains($0.x) && (0...1).contains($0.y) })
        let trials = [Trial(stimulus: "a", expected: "0,3,7", response: "0,3,5"), Trial(stimulus: "b", expected: "2,5,6", response: "6")]
        #expect(Module.tracking.score(trials)["accuracy"] == 50)
    }

    @Test func recallDeduplicationAndIntrusions() {
        let trial = Trial(stimulus: "words", expected: "clock park cup leaf", response: "CUP cup, Tree park")
        #expect(Module.recall.score([trial]) == ["correct": 2, "intrusions": 1])
    }

    @Test func forcedChoicesAndTimeouts() {
        let trials = [Trial(stimulus: "a", expected: "1", response: "1", latencyMS: 320),
                      Trial(stimulus: "b", expected: "1", response: "2", latencyMS: 190)]
        #expect(Module.symbols.score(trials) == ["correct": 1, "errors": 1])
        #expect(Module.rotation.score(trials) == ["accuracy": 50, "medianRT": 320])
        #expect(Module.rotation.score([Trial(stimulus: "shape", expected: "Same")])["accuracy"] == 0)
    }
}
