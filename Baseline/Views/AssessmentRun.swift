import SwiftUI

struct StartButton<Label: View>: View {
    let battery: Battery
    var practice = false
    @ViewBuilder var label: () -> Label
    @State private var presented = false
    var body: some View {
        Button { presented = true } label: { label() }
            .disabled(!battery.current)
            .fullScreenCover(isPresented: $presented) {
                AssessmentRun(battery: battery, practice: practice)
            }
    }
}

struct AssessmentRun: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    @Environment(\.scenePhase) private var scene
    let battery: Battery
    let practice: Bool
    @State private var group = UUID()
    @State private var order: [Module]
    @State private var index = 0
    @State private var run: Recorder?
    @State private var countdown: Int?
    @State private var rest = 0
    @State private var countTask: Task<Void, Never>?
    @State private var context: Context?
    @State private var previousIdleSetting = false

    init(battery: Battery, practice: Bool) {
        self.battery = battery
        self.practice = practice
        _order = State(initialValue: battery.randomOrder ? battery.modules.shuffled() : battery.modules)
    }
    private var module: Module { order[index] }
    private var hidden: Bool { store.library.hidden(context ?? store.library.context(on: .now)) }

    var body: some View {
        VStack(spacing: 16) {
            HStack {
                Text(practice ? "PRACTICE" : "TEST \(index+1) OF \(order.count)")
                    .font(.caption.monospaced().weight(.medium)).tracking(1).foregroundStyle(.secondary)
                Spacer()
                if let run, !run.finished {
                    TimelineView(.periodic(from: .now, by: 0.25)) { _ in
                        let seconds = Int(ceil(max(0, run.duration - run.elapsed)))
                        Text(String(format: "%d:%02d", seconds/60, seconds%60)).monospacedDigit()
                    }
                }
                Button {
                    if let run, !run.finished { run.finish(interruption: "Stopped by user") }
                    else { dismiss() }
                } label: { RoundIcon(symbol: "xmark", name: run?.finished == false ? "End session" : "Close") }
                    .buttonStyle(.plain)
            }
            if let run {
                if run.finished { results(run.session) }
                else { module.present(run).id(run.session.id).frame(maxHeight: .infinity) }
            } else if let countdown {
                Spacer()
                Text("\(countdown)").font(.system(size: 90, weight: .medium, design: .rounded))
                    .contentTransition(.numericText(countsDown: true))
                Spacer()
            } else { intro }
        }
        .padding(22).background(Color(uiColor: .systemBackground))
        .interactiveDismissDisabled()
        .onChange(of: scene) {
            if scene != .active {
                countTask?.cancel()
                countdown = nil
                run?.finish(interruption: "Lost focus")
            }
        }
        .onAppear {
            previousIdleSetting = UIApplication.shared.isIdleTimerDisabled
            UIApplication.shared.isIdleTimerDisabled = true
        }
        .onDisappear {
            countTask?.cancel()
            UIApplication.shared.isIdleTimerDisabled = previousIdleSetting
        }
    }

    private var intro: some View {
        VStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    Image(systemName: module.symbol).font(.system(size: 40)).padding(.top, 32)
                    Text(module.name).font(.largeTitle.bold())
                    Text(module.domain + "  ·  " + Int(module.settings(practice)["seconds"] ?? 0).formatted() + " sec")
                        .font(.subheadline).foregroundStyle(.secondary)
                    Divider()
                    Text(module.instructions).font(.title3).lineSpacing(4)
                    Text(practice ? "Practice stays separate from your trends." :
                            "Find a quiet spot. Leaving the app ends this test and saves it as incomplete.")
                        .font(.subheadline).foregroundStyle(.secondary)
                    if hidden { Label("Scores hidden until the experiment ends", systemImage: "eye.slash").font(.footnote) }
                }.frame(maxWidth: .infinity, alignment: .leading)
            }
            Button(rest > 0 ? "Rest · \(rest)s" : practice ? "Begin practice" : "Begin test") {
                countTask = Task {
                    do {
                        for n in [3, 2, 1] {
                            countdown = n
                            try await wait(0.8)
                        }
                        let activeContext = context ?? store.library.context(on: Date())
                        context = activeContext
                        run = Recorder(module: module, store: store, practice: practice, group: group, battery: battery,
                                       order: order.map(\.id), context: activeContext)
                        countdown = nil
                    } catch { countdown = nil }
                }
            }.buttonStyle(PrimaryButton()).disabled(rest > 0)
        }
        .assessmentTask {
            while rest > 0 { try await wait(1); rest -= 1 }
        }
    }

    private func results(_ session: Session) -> some View {
        VStack(alignment: .leading, spacing: 16) {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    Text(session.quality == .incomplete ? "Test ended" : practice ? "Practice complete" : "Test complete")
                        .font(.largeTitle.bold()).padding(.top, 34)
                    Text(module.name).font(.headline)
                    if hidden {
                        Label("Scores hidden until the experiment ends", systemImage: "eye.slash")
                    } else {
                        ForEach(session.observations) { item in
                            Divider()
                            LabeledContent(item.outcome.metric.label, value: item.formatted).monospacedDigit()
                        }
                    }
                    Text(session.trials.count == 1 ? "1 trial saved" : "\(session.trials.count) trials saved").foregroundStyle(.secondary)
                    if practice || session.quality != .valid {
                        Text((session.flags + ["Excluded from trends."]).joined(separator: " · ")).font(.subheadline)
                    }
                }.frame(maxWidth: .infinity, alignment: .leading)
            }
            if index + 1 < order.count && session.quality != .incomplete {
                Button("Next test") {
                    rest = battery.rest
                    index += 1
                    run = nil
                }.buttonStyle(PrimaryButton())
            } else {
                Button("Done") { dismiss() }.buttonStyle(PrimaryButton())
            }
        }
    }
}
