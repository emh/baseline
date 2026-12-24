import Foundation

extension Date {
    var day: Date { Calendar.current.startOfDay(for: self) }
    func adding(days: Int) -> Date { Calendar.current.date(byAdding: .day, value: days, to: self)! }
    func days(to other: Date) -> Int { Calendar.current.dateComponents([.day], from: day, to: other.day).day! }
}

extension String {
    var trimmed: String { trimmingCharacters(in: .whitespacesAndNewlines) }
}

extension Double {
    var display: String { formatted(.number.precision(.fractionLength(0...2))) }
}

struct Metric: Codable, Hashable, Identifiable {
    let id: String
    let label: String
    let unit: String
    var lowerIsBetter: Bool?
    init(_ id: String, _ label: String, _ unit: String = "count", lower: Bool? = nil) {
        self.id = id
        self.label = label
        self.unit = unit
        lowerIsBetter = lower
    }
    func format(_ value: Double) -> String {
        if unit == "%" { return value.display + "%" }
        if unit == "count" || unit.isEmpty { return value.display }
        return "\(value.display) \(unit)"
    }
}

struct Outcome: Codable, Hashable, Identifiable {
    let module: String
    let name: String
    let version: String
    let metric: Metric
    var id: String { "\(module)/\(version)/\(metric.id)" }
}

enum Phase: String, Codable, CaseIterable, Identifiable {
    case baseline = "Baseline", intervention = "Intervention", retention = "Retention"
    var id: Self { self }
}

struct Context: Codable, Hashable {
    var experiment: UUID?
    var phase: Phase?
}

enum Quality: String, Codable {
    case valid, flagged, incomplete, invalid
}

struct Measurement: Codable, Identifiable {
    var id = UUID()
    let timestamp: Date
    enum Source: String, Codable { case test, behaviour, adherence }
    let source: Source
    let sessionID: UUID
    let outcome: Outcome
    var value: Double?
    var text: String?
    let context: Context
    var quality: Quality = .valid
    var practice = false
    var included: Bool { !practice && quality == .valid && value != nil }
    var formatted: String { text ?? value.map(outcome.metric.format) ?? "—" }
}

struct Trial: Codable, Identifiable {
    var id = UUID()
    let stimulus: String
    let expected: String
    var response: String?
    var latencyMS: Double?
    var onsetMS: Double = 0
    var correct: Bool { response == expected || (expected == "withhold" && response == nil) }
    var flags: [String] = []
}

struct DeviceInfo: Codable {
    let hardware: String
    let system: String
    let input: String
    let pixels: String
    let maximumFPS: Int
    let timeZone: String
}

struct Session: Codable, Identifiable {
    var id = UUID()
    var timestamp = Date()
    let module: String
    let name: String
    let version: String
    let config: [String: Double]
    let seed: UInt64
    let device: DeviceInfo
    let practice: Bool
    let context: Context
    let groupID: UUID
    let batteryID: String
    let batteryName: String
    let order: [String]
    var trials: [Trial] = []
    var quality: Quality = .incomplete
    var flags: [String] = []
    var duration: Double = 0
    var observations: [Measurement] = []
    var status: String {
        (practice ? "Practice · " : "") + (quality == .valid ? "Complete" : quality.rawValue.capitalized)
    }
}

struct Battery: Codable, Identifiable, Hashable {
    var id = UUID().uuidString
    var name: String
    var tests: [String]
    var randomOrder = false
    var rest = 0
    var versions: [String: String] = [:]
}

struct Schedule: Codable, Identifiable {
    var id = UUID()
    let battery: Battery
    var start: Date
    var interval: Int
    var end: Date?
    func due(_ date: Date) -> Bool {
        let offset = start.days(to: date)
        return offset >= 0 && offset % interval == 0 && (end == nil || date.day < end!.day)
    }
}

struct Activity: Codable, Identifiable, Hashable {
    var id = UUID()
    var behaviour: String
    var instructions = ""
    var minutes = 0
}

struct Routine: Codable, Identifiable, Hashable {
    var id = UUID()
    var name = ""
    var days = 30
    var interval = 1
    var activities: [Activity] = []
    func due(day: Int) -> Bool { day >= 0 && day < days && day % interval == 0 }
    var planned: Int { ((days + interval - 1) / interval) * activities.count }
}

struct RoutineSchedule: Codable, Identifiable {
    var id = UUID()
    let routine: Routine
    let start: Date
    var end: Date?
    func due(_ date: Date) -> Bool {
        routine.due(day: start.days(to: date)) && (end == nil || date.day < end!.day)
    }
}

struct Experiment: Codable, Identifiable {
    var id = UUID()
    var name: String
    var hypothesis: String
    var routine: Routine
    var batteries: [Battery]
    var outcomes: [Outcome]
    var controls: [String]
    var start: Date
    var baseline = 14
    var retention = 14
    var interval = 1
    var hideResults = false
    var target = ""
    var stopped: Date?
    var days: Int { baseline + routine.days + retention }
    var end: Date { start.day.adding(days: days) }
    func phase(on date: Date) -> Phase? {
        let day = start.days(to: date)
        guard day >= 0, day < days, stopped.map({ date < $0 }) ?? true else { return nil }
        if day < baseline { return .baseline }
        if day < baseline + routine.days { return .intervention }
        return .retention
    }
    func status(on date: Date) -> String {
        if let phase = phase(on: date) { return phase.rawValue }
        if stopped != nil { return "Stopped" }
        return date.day < start.day ? "Scheduled" : "Complete"
    }
    func overlaps(_ other: Experiment) -> Bool {
        start.day < (other.stopped?.day.adding(days: 1) ?? other.end)
            && other.start.day < (stopped?.day.adding(days: 1) ?? end)
    }
}

struct LogEntry: Codable, Identifiable {
    let id: UUID
    let timestamp: Date
    let behaviour: String
    let name: String
    let context: Context
    var activity: UUID?
    var plan: UUID?
    var completed: Bool?
    var notes: String
    var observations: [Measurement]
    var summary: String {
        if completed == false { return "Skipped" }
        let fields = observations.filter { $0.source == .behaviour }.map(\.formatted)
        return fields.isEmpty ? "Completed" : fields.joined(separator: " · ")
    }
}
