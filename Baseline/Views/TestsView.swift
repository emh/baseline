import SwiftUI

struct TestsView: View {
    @Environment(Store.self) private var store
    @State private var batteries = false
    @State private var creating = false
    var body: some View {
        Page {
            PageTitle("Assessments") {
                Button { creating = true } label: { RoundIcon(symbol: "plus", name: "Create battery") }
            }
            Picker("Library", selection: $batteries) {
                Text("Tests").tag(false)
                Text("Batteries").tag(true)
            }.pickerStyle(.segmented)
            if batteries {
                Rows(store.library.batteries) { battery in
                    NavigationLink { BatteryDetail(battery: battery) } label: {
                        ItemRow(symbol: "square.stack.3d.up", title: battery.name, subtitle: battery.summary)
                    }
                }
                Button("Create battery") { creating = true }.buttonStyle(PrimaryButton())
            } else {
                Rows(Registry.modules) { test in
                    NavigationLink { BatteryDetail(battery: test.solo) } label: {
                        ItemRow(symbol: test.symbol, title: test.name, subtitle: "\(test.domain)  ·  \(test.seconds/60) min")
                    }
                }
                Text("These experimental assessments are for personal comparison. They have not been clinically validated.")
                    .font(.footnote).foregroundStyle(.secondary)
            }
            NavigationLink { ScheduleList() } label: {
                Panel { ItemRow(symbol: "calendar", title: "Manage schedule") }
            }.buttonStyle(.plain)
        }
        .sheet(isPresented: $creating) { BatteryEditor().onDisappear { batteries = true } }
    }
}

struct BatteryDetail: View {
    let battery: Battery
    @Environment(Store.self) private var store
    @State private var schedule = false
    private var solo: Module? { battery.id.hasPrefix("test-") ? battery.modules.first : nil }
    var body: some View {
        List {
            Section {
                VStack(alignment: .leading, spacing: 14) {
                    Text(battery.name).font(.title.bold())
                    Text(solo.map { $0.domain + "  ·  " + battery.summary } ?? battery.summary).foregroundStyle(.secondary)
                    if let solo { Text(solo.instructions) }
                    if battery.current {
                        StartButton(battery: battery) { Text("Start assessment") }.buttonStyle(PrimaryButton())
                        StartButton(battery: battery, practice: true) {
                            Text("Practice").font(.headline).frame(maxWidth: .infinity, minHeight: 38)
                        }.buttonStyle(.bordered)
                    } else { Text("A test version changed. Create a new battery to use the latest version.") }
                }.padding(.vertical, 8)
            }
            Section {
                Button { schedule = true } label: { Label("Schedule assessment", systemImage: "calendar.badge.plus") }
                NavigationLink("Manage schedule") { ScheduleList() }
            }
            if let solo {
                Section("Method · v\(solo.version)") {
                    Text(solo.method)
                    ForEach(solo.metrics) { m in LabeledContent(m.label, value: m.unit) }
                    if let url = URL(string: solo.reference) {
                        Link("Method reference", destination: url).foregroundStyle(Color.signal)
                    }
                    Text("Experimental phone adaptation. For personal comparison only.").font(.footnote).foregroundStyle(.secondary)
                }
            } else {
                Section(battery.randomOrder ? "Randomized order" : "Test order") {
                    ForEach(Array(battery.modules.enumerated()), id: \.offset) { index, test in
                        NavigationLink { BatteryDetail(battery: test.solo) } label: {
                            Text("\(index + 1). \(test.name)")
                        }
                    }
                    LabeledContent("Rest between tests", value: "\(battery.rest) sec")
                }
            }
            let sessions = store.sessions.filter { solo != nil ? $0.module == solo?.id : $0.batteryID == battery.id }
            if !sessions.isEmpty {
                Section("History") {
                    ForEach(sessions) { session in SessionLink(session: session) }
                }
            }
        }
        .navigationBarTitleDisplayMode(.inline)
        .sheet(isPresented: $schedule) { ScheduleEditor(battery: battery) }
    }
}

struct BatteryEditor: View {
    @Environment(Store.self) private var store
    @State private var battery = Battery(name: "", tests: [])
    @State private var editMode = EditMode.active
    var body: some View {
        Editor(title: "New battery", valid: !battery.name.trimmed.isEmpty && !battery.tests.isEmpty, save: {
            battery.name = battery.name.trimmed
            return store.update { $0.batteries.insert(battery, at: 0) }
        }) {
            Section {
                TextField("Battery name", text: $battery.name)
                Toggle("Randomize order", isOn: $battery.randomOrder)
                Stepper("Rest · \(battery.rest) sec", value: $battery.rest, in: 0...120, step: 5)
            }
            Section("Selected · \(battery.tests.isEmpty ? "0 tests" : battery.summary)") {
                ForEach(battery.tests.indices, id: \.self) { i in
                    Text(Registry.find(battery.tests[i])?.name ?? "")
                }
                .onMove { battery.tests.move(fromOffsets: $0, toOffset: $1) }
                .onDelete { battery.tests.remove(atOffsets: $0) }
            }.environment(\.editMode, $editMode)
            Section("Add a test") {
                ForEach(Registry.modules) { test in
                    Button { battery.tests.append(test.id) } label: {
                        HStack {
                            Text(test.name)
                            Spacer()
                            Image(systemName: "plus.circle")
                        }
                    }
                }
            }
        }
    }
}

struct ScheduleEditor: View {
    let battery: Battery
    @Environment(Store.self) private var store
    @State private var start = Date()
    @State private var interval = 1
    var body: some View {
        Editor(title: "Schedule", valid: true, save: {
            store.update { library in
                for i in library.schedules.indices where library.schedules[i].battery.id == battery.id && library.schedules[i].end == nil {
                    library.schedules[i].end = start.day
                }
                library.schedules.append(Schedule(battery: battery, start: start.day, interval: interval))
            }
        }) {
            Section {
                Text(battery.name)
                DatePicker("Start", selection: $start, in: Date.now.day..., displayedComponents: .date)
                Stepper(interval == 1 ? "Daily" : "Every \(interval) days", value: $interval, in: 1...90)
            } footer: {
                Text("Appears on Today. This replaces the ongoing schedule for this assessment from the start date.")
            }
        }
    }
}

struct ScheduleList: View {
    @Environment(Store.self) private var store
    @State private var selected: Battery?
    var body: some View {
        List {
            Section("Assessments") {
                let open = store.library.schedules.filter { $0.end == nil || $0.end! > Date.now.day }
                if open.isEmpty { Text("No recurring assessments").foregroundStyle(.secondary) }
                ForEach(open) { item in
                    VStack(alignment: .leading, spacing: 6) {
                        Text(item.battery.name).font(.headline)
                        Text((item.interval == 1 ? "Daily" : "Every \(item.interval) days") + " from " + item.start.formatted(date: .abbreviated, time: .omitted))
                            .foregroundStyle(.secondary)
                        if let end = item.end { Text("Until \(end, style: .date)").font(.footnote) }
                        Button("Stop schedule", role: .destructive) {
                            store.update { library in
                                if let i = library.schedules.firstIndex(where: { $0.id == item.id }) {
                                    library.schedules[i].end = Date.now.day
                                }
                            }
                        }.buttonStyle(.borderless)
                    }
                }
                Menu("Add schedule", systemImage: "plus") {
                    ForEach(store.library.batteries + Registry.modules.map(\.solo)) { b in
                        Button(b.name) { selected = b }
                    }
                }
            }
            Section("Protocols") {
                let plans = store.library.plans.filter { $0.end == nil && $0.start.adding(days: $0.routine.days) > .now }
                if plans.isEmpty { Text("No independent protocols").foregroundStyle(.secondary) }
                ForEach(plans) { plan in
                    Text(plan.routine.name)
                    Button("Stop protocol", role: .destructive) {
                        store.update { library in
                            if let i = library.plans.firstIndex(where: { $0.id == plan.id }) {
                                library.plans[i].end = Date.now.day
                            }
                        }
                    }
                }
            }
            Section { Text("Manage experiment schedules in Experiments.").font(.footnote).foregroundStyle(.secondary) }
        }.navigationTitle("Schedule").sheet(item: $selected) { ScheduleEditor(battery: $0) }
    }
}
