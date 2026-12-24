import SwiftUI

extension Module {
    static let vigilance = Module(
        id: "pvt", name: "Psychomotor Vigilance", domain: "Sustained attention", symbol: "scope", seconds: 180,
        instructions: "Keep your finger just above the pad. Wait for the circle to fill, then tap as quickly as you can. Lift your finger after each tap.",
        method: "Random 1–4 s waits. A response at 355 ms or later counts as a lapse. Early taps and responses under 100 ms are false starts. Misses at 10 s count as lapses. Display and touch delays affect timing.",
        reference: "https://www.med.upenn.edu/uep/assets/user-content/documents/Basner2011-ValidityandsensitivityofabriefPVT.pdf",
        metrics: [Metric("medianRT", "Median reaction time", "ms", lower: true), Metric("lapses", "Lapses", lower: true),
                  Metric("falseStarts", "False starts", lower: true)],
        settings: { ["seconds": $0 ? 15 : 180, "minWaitMS": 1000, "maxWaitMS": 4000, "lapseMS": 355, "timeoutMS": 10000] },
        score: { trials in
            let times = trials.correctTimes
            let misses = trials.filter { $0.response == nil }.count
            var scores = ["lapses": Double(times.filter { $0 >= 355 }.count + misses),
                          "falseStarts": Double(trials.count - times.count - misses)]
            scores["medianRT"] = times.median
            return scores
        }, present: { AnyView(VigilanceTask(run: $0)) })

    static let goNoGo = Module(
        id: "go", name: "Go/No-Go", domain: "Inhibition", symbol: "hand.tap", seconds: 60,
        instructions: "Tap for each circle (○). Do nothing for a cross (×). Respond once per symbol, even when the same symbol repeats.",
        method: "48 circles and 12 crosses in random order, one per second. A tap on a cross is a commission. A missed circle is an omission. The short length limits precision.",
        reference: "https://knowledge.lancashire.ac.uk/id/eprint/25957/1/25957%20efficiency%20effectiveness%20and%20anxiety_FINAL.pdf",
        metrics: [Metric("commission", "Commission errors", lower: true), Metric("omission", "Omission errors", lower: true)],
        settings: { ["seconds": $0 ? 10 : 60, "goFraction": 0.8, "periodMS": 1000, "visibleMS": 600] },
        score: { trials in
            ["commission": Double(trials.filter { $0.expected == "withhold" && !$0.correct }.count),
             "omission": Double(trials.filter { $0.expected == "tap" && !$0.correct }.count)]
        }, present: { AnyView(PacedTask(run: $0, memory: false)) })

    static let nBack = Module(
        id: "nback", name: "N-back", domain: "Working memory", symbol: "square.stack", seconds: 120,
        instructions: "Tap only when the letter matches the one two places back. For A, K, A, tap on the second A. Watch the first two letters without tapping.",
        method: "Two-back, 500 ms letter and 2.5 s blank. The first two letters are unscored. Sensitivity is z(hit rate) − z(false alarm rate), adding 0.5 per cell. Letter familiarity and practice can affect results.",
        reference: "https://www.psytoolkit.org/library/nback2.html",
        metrics: [Metric("accuracy", "Accuracy", "%", lower: false), Metric("sensitivity", "Sensitivity", "d′", lower: false),
                  Metric("medianRT", "Median hit time", "ms", lower: true)],
        settings: { ["seconds": $0 ? 24 : 120, "n": 2, "periodMS": 3000, "visibleMS": 500, "targets": $0 ? 2 : 12] },
        score: { trials in
            let scored = Array(trials.dropFirst(2))
            let targets = scored.filter { $0.expected == "tap" }
            let others = scored.filter { $0.expected == "withhold" }
            let hit = (Double(targets.filter(\.correct).count) + 0.5) / (Double(targets.count) + 1)
            let falseAlarm = (Double(others.filter { !$0.correct }.count) + 0.5) / (Double(others.count) + 1)
            var scores = ["accuracy": scored.accuracy, "sensitivity": z(hit) - z(falseAlarm)]
            scores["medianRT"] = scored.correctTimes.median
            return scores
        }, present: { AnyView(PacedTask(run: $0, memory: true)) })

    private static func z(_ p: Double) -> Double {
        var low = -8.0, high = 8.0
        for _ in 0..<48 {
            let middle = (low + high) / 2
            if (1 + erf(middle / sqrt(2))) / 2 < p { low = middle } else { high = middle }
        }
        return (low + high) / 2
    }
}

private struct TapPad: View {
    let title: String
    let tap: () -> Void
    @GestureState private var down = false
    @State private var pressed = false
    var body: some View {
        Text(title).font(.title3.bold()).frame(maxWidth: .infinity, minHeight: 130)
            .foregroundStyle(Color(uiColor: .systemBackground))
            .background(.primary.opacity(down ? 0.7 : 1), in: .rect(cornerRadius: 24))
            .contentShape(Rectangle())
            .gesture(DragGesture(minimumDistance: 0)
                .updating($down) { _, state, _ in state = true }
                .onChanged { _ in
                    if !pressed { pressed = true; tap() }
                }.onEnded { _ in pressed = false })
            .onChange(of: down) { if !down { pressed = false } }
            .accessibilityAddTraits(.isButton)
            .accessibilityAction { tap() }
    }
}

private struct VigilanceTask: View {
    let run: Recorder
    @State private var onset: Double?
    @State private var waiting = false
    @State private var generation = 0
    @State private var delay = 0.0
    @State private var waitStart = 0.0
    @State private var rng: Generator?
    @State private var message = "Wait"

    var body: some View {
        VStack(spacing: 24) {
            Spacer()
            Circle().fill(onset == nil ? Color.clear : .primary)
                .overlay(Circle().stroke(.secondary, lineWidth: 2)).frame(width: 110, height: 110)
            Text(message).font(.title2)
            Spacer()
            TapPad(title: "Tap") { respond() }
        }
        .task(id: generation) {
            do {
                if rng == nil { rng = Generator(run.seed) }
                if generation > 0 { try await wait(0.25) }
                message = "Wait"
                delay = Double(rng!.next(3001) + 1000) / 1000
                waitStart = run.elapsed
                if waitStart + delay >= run.duration {
                    try await wait(run.duration - waitStart)
                    run.finish()
                    return
                }
                waiting = true
                try await wait(delay)
                waiting = false
                onset = run.elapsed
                message = "Tap now"
                try await wait(min(10, run.duration - run.elapsed))
                if let onset, run.elapsed - onset >= 10 {
                    run.record(Trial(stimulus: stimulus, expected: "tap"), onset: onset)
                }
                advance()
            } catch { /* replaced by next trial */ }
        }
    }
    private var stimulus: String { "Circle after \(Int((delay * 1000).rounded())) ms" }
    private func respond() {
        if let onset {
            let latency = (run.elapsed - onset) * 1000
            run.record(Trial(stimulus: stimulus, expected: "tap", response: "tap", latencyMS: latency), onset: onset)
            message = latency < 100 ? "Too soon" : ""
        } else if waiting {
            run.record(Trial(stimulus: stimulus, expected: "withhold", response: "tap",
                             latencyMS: (run.elapsed - waitStart) * 1000, flags: ["Early tap"]), onset: waitStart)
            message = "Too soon"
        } else { return }
        advance()
    }
    private func advance() {
        waiting = false
        onset = nil
        if run.elapsed >= run.duration { run.finish() } else { generation += 1 }
    }
}

struct Cue {
    let symbol: String
    let tap: Bool

    static func series(seed: UInt64, count: Int, memory: Bool) -> [Cue] {
        var rng = Generator(seed)
        if !memory {
            return rng.shuffle((0..<count).map { Cue(symbol: $0 % 5 == 0 ? "×" : "○", tap: $0 % 5 != 0) })
        }
        let indices = Set(rng.shuffle(Array(2..<count)).prefix(count == 8 ? 2 : 12))
        let letters = Array("BCDFGHJKLM").map(String.init)
        var cues: [Cue] = []
        for i in 0..<count {
            let earlier = i >= 2 ? cues[i-2].symbol : ""
            let options = letters.filter { $0 != earlier }
            let match = indices.contains(i)
            cues.append(Cue(symbol: match ? earlier : options[rng.next(options.count)], tap: match))
        }
        return cues
    }
}

private struct PacedTask: View {
    let run: Recorder
    let memory: Bool
    @State private var symbol = ""
    @State private var onset: Double?
    @State private var response: Double?
    var body: some View {
        VStack {
            Spacer()
            Text(symbol.isEmpty ? " " : symbol).font(.system(size: 116, weight: .medium, design: .monospaced))
            Spacer()
            TapPad(title: memory ? "Match" : "Tap for ○") {
                if response == nil, let onset { response = (run.elapsed - onset) * 1000 }
            }
        }
        .assessmentTask {
            let period = memory ? 3.0 : 1.0
            let cues = Cue.series(seed: run.seed, count: Int(run.duration / period), memory: memory)
            let start = run.elapsed
            for (i, cue) in cues.enumerated() {
                response = nil
                symbol = cue.symbol
                let shown = run.elapsed
                onset = shown
                try await wait(memory ? 0.5 : 0.6)
                symbol = ""
                try await wait(start + Double(i + 1) * period - run.elapsed)
                run.record(Trial(stimulus: cue.symbol, expected: cue.tap ? "tap" : "withhold",
                                 response: response == nil ? nil : "tap", latencyMS: response), onset: shown)
            }
            run.finish()
        }
    }
}
