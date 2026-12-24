import SwiftUI

extension Color {
    static let paper = Color(uiColor: UIColor { $0.userInterfaceStyle == .dark ?
        UIColor(white: 0.065, alpha: 1) : UIColor(red: 0.967, green: 0.968, blue: 0.957, alpha: 1) })
    static let panel = Color(uiColor: .secondarySystemGroupedBackground)
    static let signal = Color(uiColor: UIColor { $0.userInterfaceStyle == .dark ?
        UIColor(red: 0.5, green: 0.89, blue: 0.77, alpha: 1) : UIColor(red: 0.04, green: 0.44, blue: 0.37, alpha: 1) })
    static let ink = Color(red: 0.075, green: 0.115, blue: 0.12)
}

struct Mark: View {
    var body: some View {
        HStack(alignment: .bottom, spacing: 1.6) {
            ForEach([4, 9, 15, 22, 13, 7, 3], id: \.self) { height in
                Capsule().frame(width: 2.7, height: CGFloat(height))
            }
        }.accessibilityHidden(true)
    }
}

struct Page<Content: View>: View {
    @ViewBuilder var content: () -> Content
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 24, content: content)
                .padding(.horizontal, 20).padding(.top, 10).padding(.bottom, 32)
                .frame(maxWidth: 650)
        }
        .background(Color.paper)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar(.hidden, for: .navigationBar)
    }
}

struct PageTitle<Trailing: View>: View {
    let title: String
    @ViewBuilder var trailing: () -> Trailing
    init(_ title: String, @ViewBuilder trailing: @escaping () -> Trailing) {
        self.title = title
        self.trailing = trailing
    }
    var body: some View {
        HStack {
            Text(title).font(.largeTitle.bold()).tracking(-0.9).accessibilityAddTraits(.isHeader)
            Spacer()
            trailing()
        }
    }
}

struct SectionTitle: View {
    let title: String
    var action: String?
    var perform: (() -> Void)?
    init(_ title: String, action: String? = nil, perform: (() -> Void)? = nil) {
        self.title = title
        self.action = action
        self.perform = perform
    }
    var body: some View {
        HStack(alignment: .firstTextBaseline) {
            Text(title).font(.title3.weight(.semibold)).tracking(-0.35).accessibilityAddTraits(.isHeader)
            Spacer()
            if let action, let perform {
                Button(action, action: perform).font(.subheadline.weight(.medium)).foregroundStyle(.secondary)
            }
        }
    }
}

struct RoundIcon: View {
    let symbol: String
    let name: String
    var body: some View {
        Image(systemName: symbol).font(.system(size: 18, weight: .medium))
            .frame(width: 43, height: 43)
            .background(Color.panel, in: Circle())
            .overlay(Circle().stroke(.primary.opacity(0.06)))
            .accessibilityLabel(name)
    }
}

struct PrimaryButton: ButtonStyle {
    @Environment(\.isEnabled) private var enabled
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.headline).frame(maxWidth: .infinity).padding(.vertical, 16)
            .foregroundStyle(Color(uiColor: .systemBackground))
            .background(Color.primary, in: Capsule())
            .opacity(!enabled ? 0.35 : configuration.isPressed ? 0.7 : 1)
    }
}

struct Panel<Content: View>: View {
    @ViewBuilder var content: () -> Content
    var body: some View {
        VStack(alignment: .leading, spacing: 0, content: content)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.panel, in: .rect(cornerRadius: 21))
            .overlay(RoundedRectangle(cornerRadius: 21).stroke(.primary.opacity(0.045)))
    }
}

struct ItemRow: View {
    let symbol: String
    let title: String
    var subtitle: String?
    var trailing = "chevron.right"
    var active = false
    var body: some View {
        HStack(spacing: 13) {
            Image(systemName: symbol).font(.system(size: 20, weight: .regular))
                .frame(width: 29).accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 3) {
                Text(title).font(.body.weight(.medium)).foregroundStyle(.primary)
                if let subtitle, !subtitle.isEmpty {
                    Text(subtitle).font(.subheadline).foregroundStyle(.secondary).lineLimit(3)
                }
            }
            Spacer(minLength: 4)
            if !trailing.isEmpty {
                Image(systemName: trailing)
                    .font(.system(size: trailing == "chevron.right" ? 13 : 22, weight: trailing == "chevron.right" ? .semibold : .regular))
                    .foregroundStyle(active ? Color.signal : .secondary)
            }
        }.padding(.horizontal, 17).frame(minHeight: 57).padding(.vertical, 4).contentShape(Rectangle())
    }
}

struct Rows<Values: RandomAccessCollection, Content: View>: View where Values.Element: Identifiable {
    let items: Values
    @ViewBuilder var content: (Values.Element) -> Content
    init(_ items: Values, @ViewBuilder content: @escaping (Values.Element) -> Content) {
        self.items = items
        self.content = content
    }
    var body: some View {
        Panel {
            ForEach(items) { item in
                if item.id != items.first?.id { Divider().padding(.leading, 59) }
                content(item).buttonStyle(.plain)
            }
        }
    }
}

struct Editor<Content: View>: View {
    @Environment(\.dismiss) private var dismiss
    let title: String
    var confirm = "Save"
    let valid: Bool
    let save: () -> Bool
    @ViewBuilder var content: () -> Content
    var body: some View {
        NavigationStack {
            Form(content: content)
                .scrollDismissesKeyboard(.interactively)
                .navigationTitle(title)
                .navigationBarTitleDisplayMode(.inline)
                .toolbar {
                    ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
                    ToolbarItem(placement: .confirmationAction) {
                        Button(confirm) { if save() { dismiss() } }.disabled(!valid)
                    }
                }
        }
    }
}

struct InlineNote: View {
    let symbol: String
    let title: String
    let text: String
    var body: some View {
        Panel {
            VStack(alignment: .leading, spacing: 10) {
                Label(title, systemImage: symbol).font(.headline)
                Text(text).font(.subheadline).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
            }.padding(19)
        }
    }
}
