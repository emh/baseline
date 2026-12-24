import SwiftUI

struct LogView: View {
    @Environment(Store.self) private var store
    @State private var request: LogRequest?
    @State private var creating = false
    @State private var history = false
    @State private var manage = false
    var body: some View {
        Page {
            PageTitle("Behaviours") {
                Button { creating = true } label: { RoundIcon(symbol: "plus", name: "New behaviour") }
            }
            Picker("View", selection: $history) {
                Text("Library").tag(false)
                Text("History").tag(true)
            }.pickerStyle(.segmented)
            if history {
                if store.library.entries.isEmpty {
                    InlineNote(symbol: "square.and.pencil", title: "No entries yet", text: "Tap a behaviour in your library to log it.")
                }
                Rows(store.library.entries.sorted { $0.timestamp > $1.timestamp }) { entry in
                    NavigationLink { EntryDetail(entryID: entry.id) } label: {
                        ItemRow(symbol: store.library.behaviour(entry.behaviour)?.symbol ?? "square.and.pencil", title: entry.name,
                                subtitle: entry.timestamp.formatted() + "\n" + entry.summary)
                    }
                }
            } else {
                VStack(spacing: 12) {
                    SectionTitle("Daily check-in", action: "Manage") { manage = true }
                    let pinned = store.library.pinned.compactMap(store.library.behaviour)
                    if pinned.isEmpty { Text("Choose behaviours to show on Today.").foregroundStyle(.secondary) }
                    behaviourRows(pinned)
                }
                VStack(spacing: 12) {
                    SectionTitle("All behaviours")
                    behaviourRows(store.library.behaviours)
                }
                Button("New behaviour") { creating = true }.buttonStyle(PrimaryButton())
            }
        }
        .sheet(item: $request) { LogEditor(request: $0) }
        .sheet(isPresented: $creating) { BehaviourEditor() }
        .sheet(isPresented: $manage) { PinEditor() }
    }

    private func behaviourRows(_ behaviours: [Behaviour]) -> some View {
        Rows(behaviours) { item in
            Button { request = LogRequest(behaviour: item) } label: {
                ItemRow(symbol: item.symbol, title: item.name, subtitle: item.category, trailing: "plus.circle")
            }
        }
    }
}

struct PinEditor: View {
    @Environment(Store.self) private var store
    @State private var selected: [String] = []
    var body: some View {
        Editor(title: "Daily check-in", valid: true, save: { store.update { $0.pinned = selected } }) {
            Section {
                ForEach(store.library.behaviours) { b in
                    Toggle(b.name, isOn: Binding(get: { selected.contains(b.id) }, set: { add in
                        if add { selected.append(b.id) } else { selected.removeAll { $0 == b.id } }
                    }))
                }
            } footer: { Text("Selected behaviours appear every day. Active experiments can add required logs.") }
        }.onAppear { selected = store.library.pinned }
    }
}

struct BehaviourEditor: View {
    @Environment(Store.self) private var store
    @State private var name = ""
    @State private var fields = [Field()]
    @State private var choices: [String: String] = [:]
    @State private var pin = true
    private var valid: Bool {
        !name.trimmed.isEmpty && !fields.isEmpty &&
        !store.library.behaviours.contains { $0.name.lowercased() == name.trimmed.lowercased() } &&
        fields.allSatisfy { !$0.name.trimmed.isEmpty && (!$0.type.choices || options($0).count >= 2) } &&
        Set(fields.map { $0.name.trimmed.lowercased() }).count == fields.count
    }
    private func options(_ field: Field) -> [String] {
        var seen = Set<String>()
        return (choices[field.id] ?? "").split(separator: ",").map { String($0).trimmed }
            .filter { !$0.isEmpty && seen.insert($0).inserted }
    }
    var body: some View {
        Editor(title: "New behaviour", valid: valid, save: {
            let schema = fields.map { f in
                var copy = f
                copy.name = f.name.trimmed
                copy.options = options(f)
                return copy
            }
            let behaviour = Behaviour(name: name.trimmed, category: "Custom", symbol: "slider.horizontal.3", fields: schema)
            return store.update { library in
                library.behaviours.insert(behaviour, at: 0)
                if pin { library.pinned.append(behaviour.id) }
            }
        }) {
            Section {
                TextField("Behaviour name", text: $name)
                Toggle("Include in daily check-in", isOn: $pin)
            } footer: { Text("Give the behaviour and each field a unique name. Log again to record another occurrence.") }
            ForEach($fields) { $field in
                Section("Field") {
                    TextField("Field name", text: $field.name)
                    Picker("Type", selection: $field.type) {
                        ForEach(FieldType.allCases, id: \.self) { type in Text(type.rawValue).tag(type) }
                    }
                    if field.type == .integer || field.type == .decimal {
                        TextField("Unit, e.g. km", text: $field.unit)
                    }
                    if field.type == .rating {
                        Stepper("Scale · 1 to \(field.maximum)", value: $field.maximum, in: 2...10)
                    }
                    if field.type.choices {
                        TextField("Two or more options, comma separated", text: Binding(get: { choices[field.id] ?? "" }, set: { choices[field.id] = $0 }))
                    }
                    if fields.count > 1 {
                        Button("Remove field", role: .destructive) {
                            let id = field.id
                            fields.removeAll { $0.id == id }
                        }
                    }
                }
            }
            Button("Add field", systemImage: "plus") { fields.append(Field()) }
        }
    }
}

struct LogEditor: View {
    @Environment(Store.self) private var store
    @State var request: LogRequest
    @State private var values: [String: String] = [:]
    @State private var notes = ""
    @State private var skipped = false
    @State private var initialized = false
    private var isTask: Bool { request.activity != nil || request.entry?.activity != nil }
    private var valid: Bool {
        if skipped { return true }
        let fields = request.behaviour.fields
        return fields.contains { !(values[$0.id] ?? "").trimmed.isEmpty && $0.type != .time } ||
            fields.allSatisfy { $0.type == .time }
    }
    private var validNumbers: Bool {
        skipped || request.behaviour.fields.allSatisfy { f in
            let value = values[f.id] ?? ""
            return !f.type.numeric || value.isEmpty || f.number(value) != nil
        }
    }
    var body: some View {
        Editor(title: request.behaviour.name, valid: valid && validNumbers, save: {
            let context: Context
            if let entry = request.entry, entry.timestamp == request.date {
                context = entry.context
            } else {
                context = store.library.context(on: request.date)
            }
            let entry = request.makeEntry(context: context, values: values, notes: notes, skipped: skipped)
            return store.update { $0.upsert(entry) }
        }) {
            if isTask {
                Section(request.planName ?? "Protocol") {
                    if let activity = request.activity {
                        if !activity.instructions.isEmpty { Text(activity.instructions) }
                        if activity.minutes > 0 { ActivityTimer(minutes: activity.minutes) }
                    }
                    Picker("Adherence", selection: $skipped) {
                        Text("Completed").tag(false)
                        Text("Skipped").tag(true)
                    }.pickerStyle(.segmented)
                }
            } else {
                DatePicker("Recorded", selection: $request.date, in: ...Date.now)
            }
            if !skipped {
                Section {
                    ForEach(request.behaviour.fields) { field in
                        FieldInput(field: field, value: Binding(get: { values[field.id] ?? "" }, set: { values[field.id] = $0 }), date: request.date)
                    }
                } footer: {
                    if !validNumbers { Text("Check the numbers. Durations use positive minutes.").foregroundStyle(.red) }
                    else if !valid { Text("Enter at least one measurement.") }
                }
            }
            Section("Notes") { TextField("Anything unusual?", text: $notes, axis: .vertical).lineLimit(2...5) }
        }
        .onAppear {
            guard !initialized else { return }
            initialized = true
            notes = request.entry?.notes ?? ""
            skipped = request.entry?.completed == false
            for f in request.behaviour.fields {
                if let o = request.entry?.observations.first(where: { $0.outcome.metric.id == f.id }) {
                    if let text = o.text, f.type != .time { values[f.id] = text }
                    else if let n = o.value { values[f.id] = n.rounded() == n ? String(Int(n)) : String(n) }
                } else if f.type == .time {
                    let time = Calendar.current.dateComponents([.hour, .minute], from: request.date)
                    values[f.id] = String((time.hour ?? 0) * 60 + (time.minute ?? 0))
                }
            }
        }
    }
}

private struct FieldInput: View {
    let field: Field
    @Binding var value: String
    let date: Date
    var body: some View {
        switch field.type {
        case .yesNo, .single, .rating:
            let options = field.type == .rating ? (1...field.maximum).map(String.init) : field.type == .yesNo ? ["Yes", "No"] : field.options
            Picker(field.name, selection: $value) {
                Text("Select").tag("")
                ForEach(options, id: \.self) { item in Text(item).tag(item) }
            }
        case .multiple:
            VStack(alignment: .leading) {
                Text(field.name).font(.headline)
                ForEach(field.options, id: \.self) { item in
                    Toggle(item, isOn: Binding(get: { value.components(separatedBy: ", ").contains(item) }, set: { on in
                        var items = value.components(separatedBy: ", ").filter { !$0.isEmpty && $0 != item }
                        if on { items.append(item) }
                        value = items.joined(separator: ", ")
                    }))
                }
            }
        case .time:
            DatePicker(field.name, selection: Binding(get: {
                let minutes = Int(value) ?? 0
                return Calendar.current.date(bySettingHour: minutes / 60, minute: minutes % 60, second: 0, of: date) ?? date
            }, set: { time in
                value = String(Calendar.current.component(.hour, from: time) * 60 + Calendar.current.component(.minute, from: time))
            }), displayedComponents: .hourAndMinute)
        case .text:
            LabeledContent(field.name) { TextField("Enter text", text: $value).multilineTextAlignment(.trailing) }
        default:
            HStack {
                Text(field.name)
                Spacer()
                TextField("Value", text: $value).multilineTextAlignment(.trailing)
                    .keyboardType(field.type == .integer ? .numberPad : .decimalPad)
                    .accessibilityLabel(field.name)
                if !field.metric.unit.isEmpty { Text(field.metric.unit).foregroundStyle(.secondary) }
            }
        }
    }
}

private struct ActivityTimer: View {
    let minutes: Int
    @State private var end: Date?
    var body: some View {
        TimelineView(.periodic(from: .now, by: 1)) { tick in
            let left = max(0, Int(ceil(end?.timeIntervalSince(tick.date) ?? Double(minutes * 60))))
            HStack {
                Text(String(format: "%02d:%02d", left/60, left%60)).font(.title2.monospacedDigit())
                Spacer()
                Button(end == nil ? "Start timer" : "Reset") {
                    end = end == nil ? Date.now.addingTimeInterval(Double(minutes * 60)) : nil
                }
            }
        }
    }
}

struct EntryDetail: View {
    @Environment(Store.self) private var store
    let entryID: UUID
    @State private var editing: LogRequest?
    var body: some View {
        List {
            if let entry = store.library.entries.first(where: { $0.id == entryID }) {
                Section(entry.name) {
                    LabeledContent("Recorded", value: entry.timestamp.formatted())
                    if let phase = entry.context.phase { LabeledContent("Phase", value: phase.rawValue) }
                    ForEach(entry.observations) { item in LabeledContent(item.outcome.metric.label, value: item.formatted) }
                    if !entry.notes.isEmpty { Text(entry.notes) }
                }
                if let b = store.library.behaviour(entry.behaviour) {
                    Button("Edit entry") { editing = LogRequest(behaviour: b, date: entry.timestamp, entry: entry) }
                }
            }
        }.navigationTitle("Entry").sheet(item: $editing) { LogEditor(request: $0) }
    }
}
