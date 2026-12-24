import SwiftUI

struct ExperimentsView: View {
    @Environment(Store.self) private var store
    @State private var creating = false
    @State private var protocolEditor = false
    var body: some View {
        Page {
            PageTitle("Experiments") {
                Button { creating = true } label: { RoundIcon(symbol: "plus", name: "New experiment") }
            }
            if store.library.experiments.isEmpty {
                Panel {
                    VStack(alignment: .leading, spacing: 18) {
                        PhaseBar(lengths: [14, 30, 14])
                        Text("Measure a change").font(.title2.bold())
                        Text("Start with your usual routine. Introduce one change, then see what persists when you stop.")
                            .font(.subheadline).foregroundStyle(.secondary)
                        Button("New experiment") { creating = true }.buttonStyle(PrimaryButton())
                    }.padding(20)
                }
            } else {
                Rows(store.library.experiments) { study in
                    NavigationLink { ExperimentDetail(id: study.id) } label: {
                        ItemRow(symbol: "flask", title: study.name,
                                subtitle: "\(study.status(on: .now)) · \(study.start.formatted(date: .abbreviated, time: .omitted))")
                    }
                }
            }
            VStack(spacing: 12) {
                SectionTitle("Protocols", action: "New protocol") { protocolEditor = true }
                if store.library.routines.isEmpty {
                    Button { protocolEditor = true } label: {
                        Panel { ItemRow(symbol: "list.bullet.clipboard", title: "Create a protocol", subtitle: "Plan a repeatable routine", trailing: "plus.circle") }
                    }.buttonStyle(.plain)
                } else {
                    Rows(store.library.routines) { routine in
                        NavigationLink { RoutineDetail(routine: routine) } label: {
                            ItemRow(symbol: "list.bullet.clipboard", title: routine.name, subtitle: routine.summary)
                        }
                    }
                }
            }
        }
        .sheet(isPresented: $creating) { ExperimentEditor() }
        .sheet(isPresented: $protocolEditor) { RoutineEditor() }
    }
}

extension Routine {
    var summary: String { "\(days) days · " + (interval == 1 ? "Daily" : "Every \(interval) days") }
}

struct RoutineEditor: View {
    @Environment(Store.self) private var store
    @State private var routine = Routine()
    @State private var addingActivity = false
    @State private var search = ""
    var created: ((Routine) -> Void)?
    var body: some View {
        Editor(title: "New protocol", valid: !routine.name.trimmed.isEmpty && !routine.activities.isEmpty, save: {
            routine.name = routine.name.trimmed
            guard store.update({ $0.routines.insert(routine, at: 0) }) else { return false }
            created?(routine)
            return true
        }) {
            Section("Plan") {
                TextField("Protocol name", text: $routine.name)
                Stepper("\(routine.days) days", value: $routine.days, in: 1...365)
                Stepper(routine.interval == 1 ? "Daily" : "Every \(routine.interval) days", value: $routine.interval, in: 1...30)
            }
            ForEach($routine.activities) { $item in
                Section("Activity") {
                    Picker("Behaviour", selection: $item.behaviour) {
                        ForEach(store.library.behaviours) { b in Text(b.name).tag(b.id) }
                    }
                    TextField("Instructions or quantity", text: $item.instructions, axis: .vertical)
                    Stepper(item.minutes == 0 ? "No timer" : "Timer · \(item.minutes) min", value: $item.minutes, in: 0...180)
                    Button("Remove", role: .destructive) {
                        let id = item.id
                        routine.activities.removeAll { $0.id == id }
                    }
                }
            }
            Button("Add activity", systemImage: "plus") { search = ""; addingActivity = true }
        }
        .sheet(isPresented: $addingActivity) {
            NavigationStack {
                List(store.library.behaviours.filter { search.isEmpty || $0.name.localizedCaseInsensitiveContains(search) }) { b in
                    Button {
                        routine.activities.append(Activity(behaviour: b.id))
                        addingActivity = false
                    } label: { Label(b.name, systemImage: b.symbol) }
                }.navigationTitle("Choose activity")
                    .searchable(text: $search, prompt: "Search behaviours")
                    .toolbar { Button("Cancel") { addingActivity = false } }
            }
        }
    }
}

struct RoutineDetail: View {
    let routine: Routine
    @Environment(Store.self) private var store
    @State private var start = Date()
    @State private var creating = false
    var body: some View {
        List {
            Section(routine.summary) {
                ForEach(routine.activities) { activity in
                    VStack(alignment: .leading, spacing: 6) {
                        Text(store.library.behaviour(activity.behaviour)?.name ?? "").font(.headline)
                        if !activity.instructions.isEmpty { Text(activity.instructions) }
                        if activity.minutes > 0 { Label("\(activity.minutes) min", systemImage: "timer").font(.subheadline) }
                    }
                }
            }
            Section {
                Button("Use in experiment") { creating = true }
            }
            Section("Run independently") {
                let active = store.library.plans.first { $0.routine.id == routine.id && $0.end == nil && $0.start.adding(days: routine.days) > Date.now }
                if let active {
                    LabeledContent("Starting", value: active.start.formatted(date: .abbreviated, time: .omitted))
                    let n = store.library.entries.filter { $0.plan == active.id && $0.completed == true }.count
                    LabeledContent("Activities completed", value: "\(n) / \(routine.planned)")
                    NavigationLink("Manage schedule") { ScheduleList() }
                } else {
                    DatePicker("Start", selection: $start, in: Date.now.day..., displayedComponents: .date)
                    Button("Schedule protocol") {
                        store.update { $0.plans.append(RoutineSchedule(routine: routine, start: start.day)) }
                    }
                }
            }
        }.navigationTitle(routine.name).sheet(isPresented: $creating) { ExperimentEditor(selectedRoutine: routine) }
    }
}

struct ExperimentEditor: View {
    @Environment(Store.self) private var store
    @State private var name = ""
    @State private var hypothesis = ""
    @State var selectedRoutine: Routine?
    @State private var creating = false
    @State private var batteries = Set<String>()
    @State private var primary = Set<Outcome>()
    @State private var controls = Set<String>()
    @State private var baseline = 14
    @State private var retention = 14
    @State private var start = Date()
    @State private var interval = 1
    @State private var hidden = false
    @State private var target = ""
    private var chosen: [Battery] { store.library.batteries.filter { batteries.contains($0.id) } }
    private var available: [Outcome] {
        var seen = Set<String>()
        return chosen.flatMap(\.modules).flatMap(\.outcomes).filter { seen.insert($0.id).inserted }
    }
    private var draft: Experiment {
        Experiment(name: name.trimmed, hypothesis: hypothesis.trimmed, routine: selectedRoutine ?? Routine(),
                   batteries: chosen.map(\.snapshot), outcomes: available.filter(primary.contains), controls: controls.sorted(),
                   start: start.day, baseline: baseline, retention: retention, interval: interval, hideResults: hidden, target: target.trimmed)
    }
    private var overlaps: Bool { store.library.experiments.contains { $0.overlaps(draft) } }
    private var valid: Bool {
        !name.trimmed.isEmpty && !hypothesis.trimmed.isEmpty && selectedRoutine != nil && !draft.outcomes.isEmpty && !overlaps
    }
    var body: some View {
        Editor(title: "New experiment", confirm: "Start", valid: valid, save: {
            let experiment = draft
            return store.update { $0.experiments.insert(experiment, at: 0) }
        }) {
            Section("Question") {
                TextField("Experiment name", text: $name)
                TextField("What do you expect to change?", text: $hypothesis, axis: .vertical).lineLimit(2...5).accessibilityIdentifier("Hypothesis")
            }
            Section("Intervention") {
                Picker("Protocol", selection: $selectedRoutine) {
                    Text("Choose").tag(nil as Routine?)
                    ForEach(store.library.routines) { r in Text(r.name).tag(Optional(r)) }
                }.pickerStyle(.navigationLink).accessibilityIdentifier("Protocol")
                Button("New protocol", systemImage: "plus") { creating = true }
            }
            Section {
                DatePicker("Start date", selection: $start, in: Date.now.day..., displayedComponents: .date)
                Stepper("Baseline · \(baseline) days", value: $baseline, in: 1...365)
                LabeledContent("Intervention", value: selectedRoutine?.summary ?? "Choose a protocol")
                Stepper("Retention · \(retention) days", value: $retention, in: 1...365)
                if overlaps { Text("Choose dates outside existing experiments.").foregroundStyle(.red) }
            } header: { Text("Phases") } footer: {
                Text("Continue assessments throughout. Follow the protocol only during intervention. Other changes and practice may also explain differences.")
            }
            Section("Assessment batteries") {
                ForEach(store.library.batteries) { b in
                    SelectionButton(title: b.name, detail: b.summary, value: b.id, selected: $batteries)
                }
                Stepper(interval == 1 ? "Test daily" : "Test every \(interval) days", value: $interval, in: 1...30)
            }
            Section("Primary outcomes") {
                if available.isEmpty { Text("Choose a battery first.").foregroundStyle(.secondary) }
                ForEach(available) { o in
                    SelectionButton(title: o.metric.label, detail: o.name, value: o, selected: $primary)
                }
                TextField("Worthwhile change, e.g. 15 ms faster", text: $target)
                Toggle("Hide scores until the end", isOn: $hidden)
            }
            Section {
                ForEach(store.library.behaviours) { b in
                    SelectionButton(title: b.name, detail: nil, value: b.id, selected: $controls)
                }
            } header: { Text("Daily controls") } footer: {
                Text("Track possible confounders throughout the study. Starting saves the plan and fixes its dates, batteries and outcomes.")
            }
        }.sheet(isPresented: $creating) { RoutineEditor { selectedRoutine = $0 } }
    }
}

private struct SelectionButton<T: Hashable>: View {
    let title: String
    let detail: String?
    let value: T
    @Binding var selected: Set<T>
    var body: some View {
        Button {
            if !selected.insert(value).inserted { selected.remove(value) }
        } label: {
            HStack {
                Image(systemName: selected.contains(value) ? "checkmark.circle.fill" : "circle")
                VStack(alignment: .leading) {
                    Text(title)
                    if let detail { Text(detail).font(.footnote).foregroundStyle(.secondary) }
                }
            }
        }.accessibilityValue(selected.contains(value) ? "Selected" : "Unselected")
    }
}
