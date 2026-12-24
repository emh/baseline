import Foundation

enum FieldType: String, CaseIterable, Codable {
    case yesNo = "Yes or no", integer = "Whole number", decimal = "Decimal", duration = "Duration"
    case time = "Time", rating = "Rating", single = "One choice", multiple = "Multiple choices", text = "Text"
    var choices: Bool { self == .single || self == .multiple }
    var numeric: Bool { [.integer, .decimal, .duration].contains(self) }
}

struct Field: Codable, Identifiable {
    var id: String
    var name: String
    var type: FieldType
    var unit: String
    var options: [String]
    var maximum: Int
    init(_ name: String = "", _ type: FieldType = .decimal, _ unit: String = "", options: [String] = [], maximum: Int = 10) {
        id = name.isEmpty ? UUID().uuidString : name.lowercased().replacingOccurrences(of: " ", with: "-")
        self.name = name
        self.type = type
        self.unit = unit
        self.options = options
        self.maximum = maximum
    }
    var metric: Metric {
        let units = switch type {
        case .duration: "min"
        case .time: "min after midnight"
        case .rating: "/ \(maximum)"
        case .integer, .decimal: unit
        default: ""
        }
        return Metric(id, name, units)
    }
    func number(_ string: String) -> Double? {
        let raw = string.trimmed.replacingOccurrences(of: ",", with: ".")
        guard let n = Double(raw), n.isFinite, abs(n) <= 1e12 else { return nil }
        if type == .integer && n.rounded() != n { return nil }
        if type == .duration && n < 0 { return nil }
        return n
    }
}

struct Behaviour: Codable, Identifiable {
    var id = UUID().uuidString
    var version = "1.0.0"
    var name: String
    var category: String
    var symbol: String
    var fields: [Field]

    static let defaults = ["sleep", "caffeine", "energy"]
    static let catalog: [Behaviour] = [
        Behaviour(id: "sleep", name: "Nightly sleep", category: "Sleep", symbol: "bed.double",
                  fields: [Field("Duration", .decimal, "h"), Field("Quality", .rating), Field("Interruptions", .integer, "times")]),
        Behaviour(id: "caffeine", name: "Caffeine", category: "Nutrition", symbol: "cup.and.saucer",
                  fields: [Field("Quantity", .decimal, "mg"), Field("Time", .time)]),
        Behaviour(id: "alcohol", name: "Alcohol", category: "Nutrition", symbol: "wineglass",
                  fields: [Field("Quantity", .decimal, "drinks"), Field("Time", .time)]),
        Behaviour(id: "fasting", name: "Fasting", category: "Nutrition", symbol: "clock",
                  fields: [Field("Start", .time), Field("End", .time), Field("Duration", .duration)]),
        Behaviour(id: "creatine", name: "Creatine", category: "Supplements", symbol: "pills",
                  fields: [Field("Quantity", .decimal, "g"), Field("Time", .time)]),
        Behaviour(id: "strength", name: "Strength training", category: "Exercise", symbol: "dumbbell",
                  fields: [Field("Duration", .duration), Field("Intensity", .rating)]),
        Behaviour(id: "aerobic", name: "Aerobic training", category: "Exercise", symbol: "figure.run",
                  fields: [Field("Duration", .duration), Field("Heart rate zone", .rating, maximum: 5)]),
        Behaviour(id: "drills", name: "Tennis ball drills", category: "Coordination", symbol: "tennisball",
                  fields: [Field("Duration", .duration), Field("Difficulty", .rating), Field("Repetitions", .integer), Field("Drops", .integer)]),
        Behaviour(id: "balance", name: "Single-leg standing", category: "Balance", symbol: "figure.cooldown",
                  fields: [Field("Duration", .duration), Field("Surface", .text), Field("Footwear", .text)]),
        Behaviour(id: "meditation", name: "Meditation", category: "Mindfulness", symbol: "figure.mind.and.body",
                  fields: [Field("Duration", .duration), Field("Technique", .single, options: ["Breathing", "Body scan", "Mantra", "Other"])]),
        Behaviour(id: "clarity", name: "Mental clarity", category: "Subjective", symbol: "brain",
                  fields: [Field("Clarity", .rating)]),
        Behaviour(id: "energy", name: "Energy", category: "Subjective", symbol: "bolt",
                  fields: [Field("Energy", .rating)]),
        Behaviour(id: "stress", name: "Stress", category: "Subjective", symbol: "waveform.path.ecg",
                  fields: [Field("Stress", .rating)])
    ]
}

struct LogRequest: Identifiable {
    let id = UUID()
    let behaviour: Behaviour
    var date = Date()
    var activity: Activity?
    var plan: UUID?
    var planName: String?
    var entry: LogEntry?

    func makeEntry(context: Context, values: [String: String], notes: String, skipped: Bool) -> LogEntry {
        let identifier = entry?.id ?? id
        var observations = [Measurement]()
        if !skipped {
            for field in behaviour.fields {
                guard let raw = values[field.id], !raw.trimmed.isEmpty else { continue }
                var number: Double?
                var text: String?
                switch field.type {
                case .single, .multiple, .text: text = raw
                case .yesNo: number = raw == "Yes" ? 1 : 0; text = raw
                case .time:
                    number = Double(raw)
                    if let minutes = Int(raw) {
                        text = String(format: "%02d:%02d", minutes / 60, minutes % 60)
                    }
                default: number = field.number(raw)
                }
                let outcome = Outcome(module: behaviour.id, name: behaviour.name, version: behaviour.version, metric: field.metric)
                observations.append(Measurement(timestamp: date, source: .behaviour, sessionID: identifier,
                                                outcome: outcome, value: number, text: text, context: context))
            }
        }
        let activityID = activity?.id ?? entry?.activity
        if let activityID {
            let outcome = Outcome(module: activityID.uuidString, name: behaviour.name, version: "1.0.0",
                                  metric: Metric("completed", "Completion", "%"))
            observations.append(Measurement(timestamp: date, source: .adherence, sessionID: identifier,
                                            outcome: outcome, value: skipped ? 0 : 100, context: context))
        }
        return LogEntry(id: identifier, timestamp: date, behaviour: behaviour.id, name: behaviour.name, context: context,
                        activity: activityID, plan: plan ?? entry?.plan, completed: activityID == nil ? nil : !skipped,
                        notes: notes.trimmed, observations: observations)
    }
}
