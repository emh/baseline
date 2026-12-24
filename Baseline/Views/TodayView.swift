import SwiftUI

struct TodayView: View {
    @Environment(Store.self) private var store
    @Environment(\.scenePhase) private var scene
    @State private var now = Date()
    @State private var selected = Date.now.day
    @State private var request: LogRequest?
    @State private var managing = false
    @State private var chooseDate = false
    private var isToday: Bool { selected.day == now.day }
    private var date: Date { isToday ? now : selected.day.addingTimeInterval(12 * 3600) }
    private var library: Library { store.library }
    private var entries: [LogEntry] { library.entries.filter { $0.timestamp.day == selected.day } }
    private var sessions: [Session] { store.sessions.filter { $0.timestamp.day == selected.day } }
    private var due: [Battery] { library.due(on: date) }
    private var tasks: [LogRequest] { library.activities(on: date) }

    var body: some View {
        Page {
            VStack(spacing: 14) {
                HStack(spacing: 9) {
                    Mark()
                    Text("Baseline").font(.title3.weight(.semibold)).tracking(-0.65)
                    Spacer()
                    NavigationLink { SettingsView() } label: { RoundIcon(symbol: "gearshape", name: "Settings") }.buttonStyle(.plain)
                }
                HStack(alignment: .firstTextBaseline) {
                    Text(isToday ? "Today" : date.formatted(.dateTime.weekday(.wide)))
                        .font(.largeTitle.bold()).tracking(-1.1).accessibilityAddTraits(.isHeader)
                    Spacer()
                    Button { chooseDate = true } label: {
                        HStack(spacing: 5) {
                            Text(date.formatted(.dateTime.month(.wide).day().year()))
                            Image(systemName: "chevron.down").font(.caption2.weight(.semibold))
                        }.font(.subheadline.weight(.medium)).foregroundStyle(.secondary)
                    }
                }
                WeekStrip(selected: $selected, now: now, marked: Set((store.sessions.map(\.timestamp) + library.entries.map(\.timestamp)).map(\.day)))
                if !isToday { Button("Back to today") { selected = now.day }.font(.subheadline) }
            }
            if let study = library.experiment(on: date), let phase = study.phase(on: date) {
                NavigationLink { ExperimentDetail(id: study.id) } label: {
                    Panel {
                        VStack(alignment: .leading, spacing: 12) {
                            Text(study.name).font(.headline)
                            Text("\(phase.rawValue) · Day \(study.start.days(to: date)+1) of \(study.days)")
                                .font(.subheadline).foregroundStyle(.secondary)
                            PhaseBar(lengths: [study.baseline, study.routine.days, study.retention], day: study.start.days(to: date))
                        }.padding(16)
                    }
                }.buttonStyle(.plain)
            }
            assessments
            if !tasks.isEmpty {
                VStack(spacing: 12) {
                    SectionTitle("Protocol activities")
                    Rows(tasks) { task in
                        Button {
                            var item = task
                            if isToday && item.entry == nil { item.date = Date() }
                            request = item
                        } label: {
                            ItemRow(symbol: task.behaviour.symbol, title: task.behaviour.name,
                                    subtitle: task.entry?.summary ?? task.activity.map {
                                        [$0.minutes > 0 ? "\($0.minutes) min" : "", $0.instructions, task.planName ?? ""].filter { !$0.isEmpty }.joined(separator: " · ")
                                    }, trailing: task.entry == nil ? "circle" : task.entry?.completed == true ? "checkmark.circle.fill" : "minus.circle",
                                    active: task.entry?.completed == true)
                        }.disabled(date.day > now.day)
                    }
                }
            }
            checkIn
            if !sessions.isEmpty || !entries.isEmpty {
                VStack(spacing: 12) {
                    SectionTitle("Recorded")
                    Rows(sessions) { session in
                        NavigationLink { SessionDetail(session: session) } label: {
                            ItemRow(symbol: "square.stack.3d.up", title: session.name, subtitle: session.status)
                        }
                    }
                    Rows(entries) { entry in
                        NavigationLink { EntryDetail(entryID: entry.id) } label: {
                            ItemRow(symbol: library.behaviour(entry.behaviour)?.symbol ?? "square.and.pencil", title: entry.name,
                                    subtitle: entry.timestamp.formatted(date: .omitted, time: .shortened) + " · " + entry.summary)
                        }
                    }
                }
            }
            if !due.isEmpty {
                NavigationLink { ScheduleList() } label: {
                    Panel { ItemRow(symbol: "calendar.badge.clock", title: "Manage schedule") }
                }.buttonStyle(.plain)
            }
        }
        .sheet(isPresented: $managing) { PinEditor() }
        .sheet(item: $request) { LogEditor(request: $0) }
        .sheet(isPresented: $chooseDate) {
            DatePicker("Day", selection: $selected, displayedComponents: .date)
                .datePickerStyle(.graphical).padding()
                .presentationDetents([.medium, .large])
                .onChange(of: selected) { chooseDate = false }
        }
        .onChange(of: scene) { if scene == .active { refresh() } }
        .onReceive(NotificationCenter.default.publisher(for: UIApplication.significantTimeChangeNotification)) { _ in refresh() }
        .onAppear { refresh() }
    }

    private func refresh() {
        if isToday { selected = Date.now.day }
        now = Date()
    }
    @ViewBuilder private var assessments: some View {
        if due.isEmpty {
            NavigationLink { ScheduleList() } label: {
                Panel { ItemRow(symbol: "calendar.badge.plus", title: "No assessments scheduled", subtitle: "Manage your schedule") }
            }.buttonStyle(.plain)
        } else {
            VStack(spacing: 12) {
                ForEach(due) { battery in
                    let done = store.completed(battery, on: date)
                    if isToday && !done && battery.current {
                        DailyCard(battery: battery)
                    } else {
                        NavigationLink { BatteryDetail(battery: battery) } label: {
                            Panel {
                                ItemRow(symbol: done ? "checkmark.circle.fill" : "square.stack.3d.up", title: battery.name,
                                        subtitle: done ? "Completed" : !battery.current ? "Version changed" : date < now ? "Not completed" : battery.summary)
                            }
                        }.buttonStyle(.plain)
                    }
                }
            }
        }
    }

    private var checkIn: some View {
        let behaviours = library.checkIns(on: date)
        let required = library.experiment(on: date)?.controls ?? []
        return VStack(spacing: 12) {
            SectionTitle("Daily check-in", action: "Manage") { managing = true }
            if behaviours.isEmpty {
                Button { managing = true } label: {
                    Panel { ItemRow(symbol: "plus.circle", title: "Choose daily behaviours") }
                }.buttonStyle(.plain)
            }
            Rows(behaviours) { behaviour in
                let recent = entries.first { $0.behaviour == behaviour.id && $0.completed != false }
                Button {
                    request = LogRequest(behaviour: behaviour, date: isToday ? Date() : date)
                } label: {
                    ItemRow(symbol: behaviour.symbol, title: behaviour.name,
                            subtitle: recent?.summary ?? (required.contains(behaviour.id) ? "Experiment control" : nil),
                            trailing: recent == nil ? "plus.circle" : "checkmark.circle.fill", active: recent != nil)
                }.disabled(date.day > now.day)
                    .accessibilityHint(recent == nil ? "Log a measurement" : "Add another measurement")
            }
        }
    }
}

private struct WeekStrip: View {
    @Binding var selected: Date
    let now: Date
    let marked: Set<Date>
    var body: some View {
        let start = Calendar.current.dateInterval(of: .weekOfYear, for: selected)?.start ?? selected.day
        HStack(spacing: 0) {
            ForEach(0..<7, id: \.self) { i in
                let day = start.adding(days: i)
                let active = selected.day == day.day
                Button { selected = day } label: {
                    VStack(spacing: 6) {
                        Text(day.formatted(.dateTime.weekday(.abbreviated)).prefix(3).uppercased())
                            .font(.system(size: 10, weight: .medium, design: .monospaced))
                            .tracking(0.6).foregroundStyle(.secondary)
                        Text(day.formatted(.dateTime.day()))
                            .font(.body.weight(active ? .semibold : .regular)).monospacedDigit()
                            .foregroundStyle(active ? Color(uiColor: .systemBackground) : day > now ? .secondary : .primary)
                            .frame(width: 35, height: 35)
                            .background(active ? Color.primary : .clear, in: Circle())
                            .overlay(Circle().stroke(!active && day.day == now.day ? Color.primary : .clear))
                            .overlay(alignment: .bottom) {
                                if marked.contains(day.day) { Circle().fill(Color.signal).frame(width: 4, height: 4).offset(y: 6) }
                            }
                    }.frame(maxWidth: .infinity).contentShape(Rectangle())
                }.buttonStyle(.plain)
                    .accessibilityLabel(day.formatted(date: .complete, time: .omitted))
                    .accessibilityAddTraits(active ? .isSelected : [])
            }
        }
    }
}

struct DailyCard: View {
    let battery: Battery
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack {
                Text("ASSESSMENT").font(.caption2.monospaced().weight(.medium)).tracking(1.4).foregroundStyle(.white.opacity(0.75))
                Spacer()
                NavigationLink { BatteryDetail(battery: battery) } label: {
                    Image(systemName: "info.circle").font(.system(size: 19)).frame(width: 36, height: 36)
                        .foregroundStyle(.white.opacity(0.85)).accessibilityLabel("Assessment details")
                }.buttonStyle(.plain)
            }.padding(.trailing, -7)
            Text(battery.name).font(.title.weight(.semibold)).tracking(-0.8).foregroundStyle(.white)
            Text(battery.summary).font(.subheadline).foregroundStyle(.white.opacity(0.78)).padding(.top, 4)
            StartButton(battery: battery) {
                HStack(spacing: 9) {
                    Image(systemName: "play.fill").font(.caption)
                    Text("Start").font(.body.weight(.semibold))
                }.padding(.horizontal, 25).frame(height: 44).foregroundStyle(Color.ink).background(.white, in: Capsule())
            }.buttonStyle(.plain).padding(.top, 23)
        }
        .padding(.horizontal, 21).padding(.top, 10).padding(.bottom, 21)
        .background { SignalPlot() }
        .background(Color.ink, in: .rect(cornerRadius: 24)).clipShape(.rect(cornerRadius: 24))
    }
}

private struct SignalPlot: View {
    var body: some View {
        Canvas { ctx, size in
            let w = size.width, h = size.height
            for x in stride(from: w * 0.45, to: w, by: 13) {
                for y in stride(from: 10.0, to: h, by: 13) {
                    ctx.fill(Path(ellipseIn: CGRect(x: x, y: y, width: 1.3, height: 1.3)), with: .color(.white.opacity(0.12)))
                }
            }
            for i in 0...29 {
                let t = Double(i) / 29
                var line = Path()
                for j in 0...220 {
                    let x = Double(j) / 220
                    let first = exp(-pow((x - 0.65 - 0.17*t) / 0.17, 2))
                    let second = exp(-pow((x - 0.39 + 0.1*t) / 0.16, 2))
                    let y = 0.69 + t*0.26 - first * (0.51 - 0.13*t) - second * (0.09 + 0.12*t) + 0.035*sin(x*18 + t*6)
                    let point = CGPoint(x: (0.32 + 0.72*x) * w, y: y * h)
                    if j == 0 { line.move(to: point) } else { line.addLine(to: point) }
                }
                let mint = Color(red: 0.51, green: 0.95, blue: 0.81)
                ctx.stroke(line, with: .linearGradient(Gradient(colors: [.clear, mint.opacity(0.84 - t*0.46), mint.opacity(0.36)]),
                                                       startPoint: CGPoint(x: w*0.35, y: 0), endPoint: CGPoint(x: w, y: 0)), lineWidth: 0.85)
            }
        }.accessibilityHidden(true)
    }
}

#Preview("Today") { NavigationStack { TodayView() }.environment(Store(root: nil)) }
#Preview("Daily check") { DailyCard(battery: Registry.batteries[0]).padding() }
