import SwiftUI

struct SessionLink: View {
    let session: Session
    var body: some View {
        NavigationLink { SessionDetail(session: session) } label: {
            VStack(alignment: .leading, spacing: 4) {
                Text(session.name).font(.body.weight(.medium))
                Text(session.timestamp.formatted(date: .abbreviated, time: .shortened) + " · " + session.status)
                    .font(.caption).foregroundStyle(.secondary)
            }
        }
    }
}

struct SessionDetail: View {
    @Environment(Store.self) private var store
    let session: Session
    var body: some View {
        List {
            Section(session.name) {
                LabeledContent("Date", value: session.timestamp.formatted())
                LabeledContent("Status", value: session.status)
                LabeledContent("Battery", value: session.batteryName)
                LabeledContent("Version", value: session.version)
                LabeledContent("Duration", value: session.duration.display + " s")
                if let phase = session.context.phase { LabeledContent("Phase", value: phase.rawValue) }
                ForEach(session.flags, id: \.self) { Text($0) }
            }
            if store.library.hidden(session.context) {
                Label("Measurements hidden until the experiment ends", systemImage: "eye.slash")
            } else {
                Section("Results") {
                    ForEach(session.observations) { o in LabeledContent(o.outcome.metric.label, value: o.formatted) }
                }
                Section("Device and configuration") {
                    LabeledContent("Hardware", value: session.device.hardware)
                    LabeledContent("iOS", value: session.device.system)
                    LabeledContent("Display", value: session.device.pixels + " · \(session.device.maximumFPS) Hz max")
                    LabeledContent("Input", value: session.device.input)
                    LabeledContent("Seed", value: String(session.seed))
                    ForEach(session.config.keys.sorted(), id: \.self) { key in
                        LabeledContent(key, value: session.config[key]?.display ?? "")
                    }
                }
                Section("Raw trials · \(session.trials.count)") {
                    ForEach(Array(session.trials.enumerated()), id: \.element.id) { i, t in
                        VStack(alignment: .leading, spacing: 6) {
                            Text("\(i+1)   \(t.stimulus)").font(.headline)
                            LabeledContent("Onset", value: t.onsetMS.display + " ms")
                            LabeledContent("Expected", value: t.expected)
                            LabeledContent("Response", value: t.response ?? "None")
                            if let rt = t.latencyMS { LabeledContent("Latency", value: rt.display + " ms") }
                            ForEach(t.flags, id: \.self) { Text($0).foregroundStyle(.secondary) }
                        }.font(.subheadline).monospacedDigit()
                    }
                }
            }
        }.navigationTitle("Session").navigationBarTitleDisplayMode(.inline).textSelection(.enabled)
    }
}

struct History: View {
    @Environment(Store.self) private var store
    @State private var selection = 0
    var body: some View {
        List {
            Picker("Records", selection: $selection) {
                Text("Assessments").tag(0)
                Text("Behaviours").tag(1)
            }.pickerStyle(.segmented)
            if selection == 0 {
                if store.sessions.isEmpty { Text("No assessments yet").foregroundStyle(.secondary) }
                ForEach(store.sessions) { session in SessionLink(session: session) }
            } else {
                if store.library.entries.isEmpty { Text("No entries yet").foregroundStyle(.secondary) }
                ForEach(store.library.entries.sorted { $0.timestamp > $1.timestamp }) { entry in
                    NavigationLink { EntryDetail(entryID: entry.id) } label: {
                        VStack(alignment: .leading) {
                            Text(entry.name)
                            Text(entry.timestamp.formatted() + " · " + entry.summary).font(.caption).foregroundStyle(.secondary)
                        }
                    }
                }
            }
        }.navigationTitle("Raw data")
    }
}
