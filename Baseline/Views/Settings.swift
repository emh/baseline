import SwiftUI
import UniformTypeIdentifiers

struct SettingsView: View {
    @AppStorage("appearance") private var appearance = "System"
    var body: some View {
        List {
            Section {
                Picker("Appearance", selection: $appearance) {
                    ForEach(["System", "Light", "Dark"], id: \.self) { Text($0) }
                }
                NavigationLink("Manage schedule") { ScheduleList() }
            }
            Section {
                NavigationLink("Inspect raw data") { History() }
                NavigationLink("Export data") { ExportView() }
            } header: { Text("Data and privacy") } footer: {
                Text("Baseline stores records on this device. Device backups may include them. Export a copy before removing the app.")
            }
            Section("About") {
                LabeledContent("Baseline", value: "1.0")
                Text("For personal experiments only. These assessments are experimental and have no clinical validation. For more consistent readings, use the same device, time of day and surroundings.")
                    .font(.subheadline).foregroundStyle(.secondary)
            }
        }.navigationTitle("Settings")
    }
}

enum ExportKind: String, CaseIterable {
    case archive = "Complete archive", observations = "Observations", trials = "Raw trials"
    var type: UTType { self == .archive ? .json : .commaSeparatedText }
    var filename: String { "Baseline-" + rawValue.replacingOccurrences(of: " ", with: "-") }

    func data(_ archive: Archive) throws -> Data {
        let iso = ISO8601DateFormatter()
        iso.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        switch self {
        case .archive:
            let encoder = JSONEncoder()
            encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
            encoder.dateEncodingStrategy = .iso8601
            return try encoder.encode(archive)
        case .observations:
            var csv = "id,timestamp,source,session,module,name,version,metric,label,value,text,unit,experiment,phase,quality,practice\r\n"
            for o in archive.observations {
                let numeric = o.value.map { String($0) } ?? ""
                let fields = [o.id.uuidString, iso.string(from: o.timestamp), o.source.rawValue, o.sessionID.uuidString,
                              o.outcome.module, o.outcome.name, o.outcome.version, o.outcome.metric.id, o.outcome.metric.label,
                              numeric, o.text ?? "", o.outcome.metric.unit, o.context.experiment?.uuidString ?? "",
                              o.context.phase?.rawValue ?? "", o.quality.rawValue, String(o.practice)]
                csv += row(fields)
            }
            return Data(csv.utf8)
        case .trials:
            var csv = "session,timestamp,module,version,seed,experiment,phase,quality,practice,trial,onset_ms,stimulus,expected,response,latency_ms,flags\r\n"
            for s in archive.sessions {
                let header = [s.id.uuidString, iso.string(from: s.timestamp), s.module, s.version, String(s.seed),
                              s.context.experiment?.uuidString ?? "", s.context.phase?.rawValue ?? "", s.quality.rawValue, String(s.practice)]
                for (index, t) in s.trials.enumerated() {
                    let latency = t.latencyMS.map { String($0) } ?? ""
                    csv += row(header + [String(index+1), String(t.onsetMS), t.stimulus, t.expected, t.response ?? "", latency, t.flags.joined(separator: " | ")])
                }
            }
            return Data(csv.utf8)
        }
    }

    private func row(_ values: [String]) -> String {
        values.map { value in
            let escape = value.trimmed.first.map { "=+-@".contains($0) } == true && Double(value) == nil
            return "\"" + (escape ? "'" : "") + value.replacingOccurrences(of: "\"", with: "\"\"") + "\""
        }.joined(separator: ",") + "\r\n"
    }
}

struct ExportFile: FileDocument {
    static var readableContentTypes: [UTType] { [.json, .commaSeparatedText] }
    let data: Data
    init(data: Data) { self.data = data }
    init(configuration: ReadConfiguration) throws { data = configuration.file.regularFileContents ?? Data() }
    func fileWrapper(configuration: WriteConfiguration) throws -> FileWrapper { FileWrapper(regularFileWithContents: data) }
}

struct ExportView: View {
    @Environment(Store.self) private var store
    @State private var kind: ExportKind = .archive
    @State private var file: ExportFile?
    @State private var saving = false
    @State private var preparing = false
    @State private var message: String?
    var body: some View {
        List {
            if store.library.experiments.contains(where: { $0.hideResults && $0.phase(on: .now) != nil }) {
                Label("Exports pause while scores are hidden to protect your experiment.", systemImage: "eye.slash")
            } else {
                Section {
                    ForEach(ExportKind.allCases, id: \.self) { item in
                        Button {
                            preparing = true
                            kind = item
                            let archive = store.archive
                            Task {
                                defer { preparing = false }
                                do {
                                    let data = try await Task.detached { try item.data(archive) }.value
                                    file = ExportFile(data: data)
                                    saving = true
                                } catch { message = error.localizedDescription }
                            }
                        } label: {
                            LabeledContent(item.rawValue, value: item == .archive ? "JSON" : "CSV")
                        }.disabled(preparing)
                    }
                } footer: {
                    Text("The JSON file includes plans, definitions, notes, measurements and raw trials. CSV files are separate tables. Exports may contain sensitive information.")
                }
                if preparing { ProgressView() }
                if let message { Text(message) }
            }
        }
        .navigationTitle("Export data")
        .fileExporter(isPresented: $saving, document: file, contentType: kind.type, defaultFilename: kind.filename) { result in
            switch result {
            case .success: message = "Export saved."
            case .failure(let error): message = error.localizedDescription
            }
        }
    }
}
