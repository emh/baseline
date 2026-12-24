import Foundation
import Observation

struct Library: Codable {
    var schema = 1
    var behaviours = Behaviour.catalog
    var pinned = Behaviour.defaults
    var batteries = Registry.batteries
    var schedules = [Schedule(battery: Registry.batteries[0], start: .now, interval: 1)]
    var routines: [Routine] = []
    var plans: [RoutineSchedule] = []
    var experiments: [Experiment] = []
    var entries: [LogEntry] = []

    func behaviour(_ id: String) -> Behaviour? { behaviours.first { $0.id == id } }
    func experiment(on date: Date) -> Experiment? { experiments.first { $0.phase(on: date) != nil } }
    func context(on date: Date) -> Context {
        let study = experiment(on: date)
        return Context(experiment: study?.id, phase: study?.phase(on: date))
    }
    func checkIns(on date: Date) -> [Behaviour] {
        var ids = pinned
        for id in experiment(on: date)?.controls ?? [] where !ids.contains(id) { ids.append(id) }
        return ids.compactMap(behaviour)
    }
    func due(on date: Date) -> [Battery] {
        var items: [Battery] = []
        let study = experiment(on: date)
        let managed = Set(study?.batteries.map(\.id) ?? [])
        if let study, study.start.days(to: date) % study.interval == 0 {
            items = study.batteries
        }
        for item in schedules where item.due(date) && !managed.contains(item.battery.id)
            && !items.contains(where: { $0.id == item.battery.id }) {
            items.append(item.battery)
        }
        return items
    }
    func activities(on date: Date) -> [LogRequest] {
        var active = plans.filter { $0.due(date) }
        if let study = experiment(on: date), study.phase(on: date) == .intervention,
           study.routine.due(day: study.start.days(to: date) - study.baseline) {
            active.insert(RoutineSchedule(id: study.id, routine: study.routine, start: study.start.adding(days: study.baseline)), at: 0)
        }
        return active.flatMap { plan in
            plan.routine.activities.compactMap { task -> LogRequest? in
                guard let b = behaviour(task.behaviour) else { return nil }
                let entry = entries.first { $0.plan == plan.id && $0.activity == task.id && $0.timestamp.day == date.day }
                return LogRequest(behaviour: b, date: entry?.timestamp ?? date, activity: task, plan: plan.id,
                                  planName: plan.routine.name, entry: entry)
            }
        }
    }
    func hidden(_ context: Context, now: Date = .now) -> Bool {
        experiments.contains { $0.id == context.experiment && $0.hideResults && $0.phase(on: now) != nil }
    }
    mutating func upsert(_ entry: LogEntry) {
        entries.removeAll { $0.id == entry.id }
        entries.insert(entry, at: 0)
    }
}

struct Archive: Codable {
    let library: Library
    let sessions: [Session]
    var observations: [Measurement] { sessions.flatMap(\.observations) + library.entries.flatMap(\.observations) }
}

@MainActor @Observable
final class Store {
    private(set) var library = Library()
    private(set) var sessions: [Session] = []
    private(set) var readOnly = false
    var error: String?
    private let root: URL?
    private let writer = DispatchQueue(label: "com.emh.Baseline.checkpoints", qos: .utility)
    private var libraryURL: URL? { root?.appending(path: "Library.json") }
    private var records: URL? { root?.appending(path: "Sessions", directoryHint: .isDirectory) }
    var archive: Archive { Archive(library: library, sessions: sessions) }

    init(root: URL? = URL.applicationSupportDirectory.appending(path: "Baseline", directoryHint: .isDirectory)) {
        self.root = root
        guard let libraryURL, let records else { return }
        do {
            let files = FileManager.default
            try files.createDirectory(at: records, withIntermediateDirectories: true)
            if files.fileExists(atPath: libraryURL.path) {
                library = try JSONDecoder().decode(Library.self, from: Data(contentsOf: libraryURL))
            } else {
                try Self.write(library, to: libraryURL)
            }
            for url in try files.contentsOfDirectory(at: records, includingPropertiesForKeys: nil) where url.pathExtension == "json" {
                var session = try JSONDecoder().decode(Session.self, from: Data(contentsOf: url))
                if session.quality == .incomplete && session.flags.isEmpty { session.flags = ["Unexpected interruption"] }
                sessions.append(session)
            }
            sessions.sort { $0.timestamp > $1.timestamp }
        } catch {
            readOnly = true
            self.error = "Unable to load the complete archive. Original files are preserved. \(error.localizedDescription)"
        }
    }

    nonisolated private static func write<T: Encodable>(_ item: T, to url: URL) throws {
        try JSONEncoder().encode(item).write(to: url, options: [.atomic, .completeFileProtection])
    }

    @discardableResult
    func update(_ change: (inout Library) -> Void) -> Bool {
        guard !readOnly else { return false }
        var copy = library
        change(&copy)
        do {
            if let libraryURL { try Self.write(copy, to: libraryURL) }
            library = copy
            return true
        } catch {
            self.error = "Couldn’t save changes. \(error.localizedDescription)"
            return false
        }
    }

    func checkpoint(_ session: Session) {
        guard let url = records?.appending(path: session.id.uuidString + ".json"), !readOnly else { return }
        writer.async {
            do { try Self.write(session, to: url) }
            catch {
                let message = "Couldn’t save the latest trial. \(error.localizedDescription)"
                Task { @MainActor in self.error = message }
            }
        }
    }

    func save(_ session: Session) {
        guard !readOnly else { return }
        sessions.insert(session, at: 0)
        do {
            if let url = records?.appending(path: session.id.uuidString + ".json") {
                try writer.sync { try Self.write(session, to: url) }
            }
        } catch {
            self.error = "Session is only in memory. Export before leaving. \(error.localizedDescription)"
        }
    }

    func completed(_ battery: Battery, on date: Date) -> Bool {
        let runs = sessions.filter {
            $0.batteryID == battery.id && !$0.practice && $0.timestamp.day == date.day && $0.quality == .valid
        }
        return Dictionary(grouping: runs, by: \.groupID).values.contains { $0.count == battery.tests.count }
    }

    var visible: [Measurement] {
        archive.observations.filter { $0.source != .test || !library.hidden($0.context) }
            .sorted { $0.timestamp < $1.timestamp }
    }
}
