import SwiftUI

@main
struct BaselineApp: App {
    #if DEBUG
    @State private var store = ProcessInfo.processInfo.arguments.contains("--in-memory") ? Store(root: nil) : Store()
    #else
    @State private var store = Store()
    #endif
    @AppStorage("appearance") private var appearance = "System"

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(store)
                .preferredColorScheme(appearance == "System" ? nil : appearance == "Dark" ? .dark : .light)
                .alert("Storage issue", isPresented: Binding(get: { store.error != nil }, set: { if !$0 { store.error = nil } })) {
                    Button("OK") { store.error = nil }
                } message: { Text(store.error ?? "") }
        }
    }
}

enum AppTab: String, CaseIterable, Identifiable {
    case today = "Today", tests = "Tests", log = "Log", experiments = "Experiments", insights = "Insights"
    var id: Self { self }
    var symbol: String {
        switch self {
        case .today: "calendar"
        case .tests: "square.stack.3d.up"
        case .log: "square.and.pencil"
        case .experiments: "flask"
        case .insights: "chart.xyaxis.line"
        }
    }
}

struct RootView: View {
    @State private var tab = AppTab.today
    @Environment(Store.self) private var store
    var body: some View {
        TabView(selection: $tab) {
            ForEach(AppTab.allCases) { item in
                Tab(item.rawValue, systemImage: item.symbol, value: item) {
                    NavigationStack {
                        switch item {
                        case .today: TodayView()
                        case .tests: TestsView()
                        case .log: LogView()
                        case .experiments: ExperimentsView()
                        case .insights: InsightsView()
                        }
                    }
                }
            }
        }
        .tint(.primary)
        .disabled(store.readOnly)
    }
}

#Preview { RootView().environment(Store(root: nil)) }
