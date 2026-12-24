import SwiftUI

struct Module: Identifiable, Sendable {
    let id: String
    var version = "1.0.0"
    let name: String
    let domain: String
    let symbol: String
    let seconds: Int
    let instructions: String
    let method: String
    let reference: String
    let metrics: [Metric]
    let settings: @Sendable (Bool) -> [String: Double]
    let score: @Sendable ([Trial]) -> [String: Double]
    // Only this boundary erases view type. Each registered module owns its task UI.
    let present: @MainActor (Recorder) -> AnyView
    var outcomes: [Outcome] { metrics.map { Outcome(module: id, name: name, version: version, metric: $0) } }
    var solo: Battery { Battery(id: "test-" + id, name: name, tests: [id], versions: [id: version]) }
}

enum Registry {
    static let modules: [Module] = [.vigilance, .goNoGo, .nBack, .rotation, .tracking, .symbols, .recall]
    static func find(_ id: String) -> Module? { modules.first { $0.id == id } }

    static let batteries = [
        Battery(id: "daily", name: "Daily Check", tests: ["pvt"]),
        Battery(id: "benchmark", name: "Cognitive Benchmark", tests: modules.map(\.id)),
        Battery(id: "extended", name: "Extended Benchmark", tests: modules.map(\.id) + modules.map(\.id), rest: 10),
        Battery(id: "visual", name: "Visual Performance", tests: ["rotation", "tracking", "pvt"]),
        Battery(id: "executive", name: "Executive Function", tests: ["nback", "go", "symbols", "rotation"])
    ]
}

extension Battery {
    var modules: [Module] { tests.compactMap(Registry.find) }
    var minutes: Int { max(1, Int(ceil(Double(modules.map(\.seconds).reduce(0,+) + max(tests.count - 1, 0) * rest) / 60))) }
    var summary: String { "\(minutes) min  ·  \(tests.count) \(tests.count == 1 ? "test" : "tests")" }
    var current: Bool { modules.count == tests.count && modules.allSatisfy { versions[$0.id] == nil || versions[$0.id] == $0.version } }
    var snapshot: Battery {
        var copy = self
        for module in modules { copy.versions[module.id] = module.version }
        return copy
    }
}

// SplitMix64. Use a stable shuffle so stimuli can be reconstructed from the recorded seed.
struct Generator {
    private var state: UInt64
    init(_ seed: UInt64) { state = seed }
    mutating func next(_ count: Int) -> Int {
        state &+= 0x9e3779b97f4a7c15
        var z = state
        z = (z ^ (z >> 30)) &* 0xbf58476d1ce4e5b9
        z = (z ^ (z >> 27)) &* 0x94d049bb133111eb
        return Int((z ^ (z >> 31)) % UInt64(count))
    }
    mutating func shuffle<T>(_ values: [T]) -> [T] {
        var result = values
        for i in result.indices.reversed() where i > 0 { result.swapAt(i, next(i+1)) }
        return result
    }
}

extension Array where Element == Double {
    var mean: Double? { isEmpty ? nil : reduce(0,+) / Double(count) }
    var median: Double? {
        guard !isEmpty else { return nil }
        let s = sorted()
        return (s[count/2] + s[(count-1)/2]) / 2
    }
}

extension Array where Element == Trial {
    var accuracy: Double { 100 * Double(filter(\.correct).count) / Double(Swift.max(count, 1)) }
    var correctTimes: [Double] { filter(\.correct).compactMap(\.latencyMS).filter { $0 >= 100 } }
}

extension DeviceInfo {
    @MainActor static func capture() -> DeviceInfo {
        var system = utsname()
        uname(&system)
        let machine = withUnsafeBytes(of: system.machine) { String(decoding: $0.prefix(while: { $0 != 0 }), as: UTF8.self) }
        let screen = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first?.screen
        let size = screen?.nativeBounds.size ?? .zero
        return DeviceInfo(hardware: ProcessInfo.processInfo.environment["SIMULATOR_MODEL_IDENTIFIER"].map { "Simulator \($0)" } ?? machine,
                          system: UIDevice.current.systemVersion, input: "Touch / onscreen controls",
                          pixels: "\(Int(size.width)) × \(Int(size.height))", maximumFPS: screen?.maximumFramesPerSecond ?? 0,
                          timeZone: TimeZone.current.identifier)
    }
}

@MainActor @Observable
final class Recorder {
    let module: Module
    private(set) var session: Session
    private(set) var finished = false
    private let store: Store
    private let start = CACurrentMediaTime()
    var seed: UInt64 { session.seed }
    var practice: Bool { session.practice }
    var elapsed: Double { CACurrentMediaTime() - start }
    var duration: Double { session.config["seconds"] ?? Double(module.seconds) }

    init(module: Module, store: Store, practice: Bool, group: UUID, battery: Battery, order: [String], context: Context) {
        self.module = module
        self.store = store
        session = Session(module: module.id, name: module.name, version: module.version,
                          config: module.settings(practice), seed: UInt64.random(in: 0...UInt64.max),
                          device: .capture(), practice: practice, context: context, groupID: group,
                          batteryID: battery.id, batteryName: battery.name, order: order)
        store.checkpoint(session)
    }

    func record(_ trial: Trial, onset: Double) {
        guard !finished else { return }
        var t = trial
        t.onsetMS = onset * 1000
        if let latency = t.latencyMS, latency < 100 { t.flags.append("Anticipation") }
        session.trials.append(t)
        session.duration = elapsed
        store.checkpoint(session)
    }

    func finish(interruption: String? = nil) {
        guard !finished else { return }
        finished = true
        session.duration = elapsed
        let trials = session.trials
        if let interruption {
            session.flags = [interruption]
        } else {
            let scores = module.score(trials)
            let anticipations = trials.filter { !$0.flags.isEmpty }.count
            let answers = trials.filter { $0.response != nil }.count
            if trials.isEmpty || answers == 0 || scores.isEmpty {
                session.quality = .invalid
                session.flags.append("No usable responses")
            } else if anticipations * 5 > trials.count {
                session.quality = .flagged
                session.flags.append("Over 20% implausible responses")
            } else {
                session.quality = .valid
            }
            session.observations = module.outcomes.compactMap { outcome in
                guard let value = scores[outcome.metric.id], value.isFinite else { return nil }
                return Measurement(timestamp: session.timestamp, source: .test, sessionID: session.id,
                                   outcome: outcome, value: value, context: session.context,
                                   quality: session.quality, practice: session.practice)
            }
        }
        store.save(session)
    }
}

func wait(_ seconds: Double) async throws {
    try await Task.sleep(for: .seconds(max(0, seconds)))
    try Task.checkCancellation()
}
