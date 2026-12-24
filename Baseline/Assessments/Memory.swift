import SwiftUI

extension Module {
    static let symbols = Module(
        id: "symbols", name: "Digit Symbol Substitution", domain: "Processing speed", symbol: "square.grid.3x3", seconds: 60,
        instructions: "Look up the large symbol in the key. Tap its number on the keypad. Work as quickly and accurately as you can until time runs out.",
        method: "Nine randomly paired symbols and digits. Counts correct and incorrect substitutions in 60 seconds. This touch adaptation is shorter than common paper versions.",
        reference: "https://www.hedtags.org/hed-resources/hed-task/tasks/hedtsk_symbol_substitution.html",
        metrics: [Metric("correct", "Correct responses", lower: false), Metric("errors", "Errors", lower: true)],
        settings: { ["seconds": $0 ? 15 : 60, "pairs": 9] },
        score: { ["correct": Double($0.filter(\.correct).count), "errors": Double($0.filter { !$0.correct }.count)] },
        present: { AnyView(SymbolTask(run: $0)) })

    static let recall = Module(
        id: "recall", name: "Word Recall", domain: "Episodic memory", symbol: "text.book.closed", seconds: 60,
        instructions: "Read each word as it appears. When the list ends, type as many as you remember in any order, separated by spaces. Spelling counts.",
        method: "Ten words at 2 s each, then 40 s for free recall. Exact matches count once. Words absent from the list are intrusions. This is a visual adaptation and typing speed affects recall.",
        reference: "https://files.alz.washington.edu/documentation/uds3-np-c2t-instructions.pdf",
        metrics: [Metric("correct", "Correct recall", lower: false), Metric("intrusions", "Intrusions", lower: true)],
        settings: { ["seconds": $0 ? 20 : 60, "words": $0 ? 4 : 10, "wordMS": 2000] },
        score: { trials in
            guard let trial = trials.last else { return [:] }
            let expected = Set(trial.expected.split(separator: " "))
            let words = (trial.response ?? "").lowercased().split { !$0.isLetter }
            return ["correct": Double(expected.intersection(words).count),
                    "intrusions": Double(words.filter { !expected.contains($0) }.count)]
        }, present: { AnyView(RecallTask(run: $0)) })
}

private struct SymbolTask: View {
    let run: Recorder
    @State private var key: [String] = []
    @State private var digit = 0
    @State private var rng = Generator(0)
    @State private var onset = 0.0
    var body: some View {
        VStack(spacing: 10) {
            if !key.isEmpty {
                Grid(horizontalSpacing: 0, verticalSpacing: 6) {
                    GridRow {
                        ForEach(key.indices, id: \.self) { i in
                            Image(systemName: key[i]).imageScale(.large).frame(maxWidth: .infinity)
                        }
                    }
                    GridRow {
                        ForEach(1...9, id: \.self) { i in Text("\(i)").font(.headline.monospacedDigit()) }
                    }
                }.padding(.vertical, 14).background(.quaternary, in: .rect(cornerRadius: 14))
                Spacer(minLength: 0)
                Image(systemName: key[digit]).font(.system(size: 54)).id(digit)
                Spacer(minLength: 0)
                LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: 3)) {
                    ForEach(1...9, id: \.self) { choice in
                        Button {
                            guard run.elapsed <= run.duration else { return }
                            let latency = (run.elapsed - onset) * 1000
                            let stimulus = "\(key[digit]) · key \(key.joined(separator: ", "))"
                            run.record(Trial(stimulus: stimulus, expected: "\(digit+1)", response: "\(choice)", latencyMS: latency), onset: onset)
                            digit = (digit + 1 + rng.next(8)) % 9
                            onset = run.elapsed
                        } label: {
                            Text("\(choice)").font(.title2.bold()).frame(maxWidth: .infinity, minHeight: 46)
                        }.buttonStyle(.bordered)
                    }
                }
            }
        }
        .assessmentTask {
            rng = Generator(run.seed)
            key = rng.shuffle(["circle", "triangle", "square", "diamond", "plus", "minus", "equal", "asterisk", "arrow.up"])
            digit = rng.next(9)
            onset = run.elapsed
            try await wait(run.duration)
            run.finish()
        }
    }
}

private struct RecallTask: View {
    let run: Recorder
    @State private var word = ""
    @State private var response = ""
    @FocusState private var typing: Bool
    @State private var recalling = false
    private static let bank = """
    gate cloud apple lake glass rug salt clock bowl mouse boat lamp moon shell fence pencil pearl duck rain
    leaf chair wheel kettle book stone key roof train field tree bread road flower sand house bell cup rope
    star car coat brush river milk spoon rock drum path grape bird door garden shirt beach coin bridge horse
    shoe garden fork cheese ball heart table flag basket snow hill goat ring plane hand paper lamp sock leaf
    plant town pond orange floor stove grass park wind desk truck fruit boot mouth watch hat ice mountain
    """
    var body: some View {
        VStack(spacing: 20) {
            if recalling {
                Text("Which words do you remember?").font(.headline)
                TextField("Separate words with spaces", text: $response, axis: .vertical)
                    .textInputAutocapitalization(.never).autocorrectionDisabled().focused($typing)
                    .lineLimit(3...6).padding().background(.quaternary, in: .rect(cornerRadius: 16))
            } else {
                Text(word).font(.largeTitle.weight(.medium))
            }
        }
        .assessmentTask {
            var rng = Generator(run.seed)
            let pool = Set(Self.bank.split(whereSeparator: \.isWhitespace).map(String.init)).sorted()
            let words = Array(rng.shuffle(pool).prefix(run.practice ? 4 : 10))
            for item in words {
                word = item
                try await wait(1.85)
                word = ""
                try await wait(0.15)
            }
            let onset = run.elapsed
            recalling = true
            typing = true
            try await wait(run.duration - onset)
            let reply = response.trimmed
            run.record(Trial(stimulus: "Free recall", expected: words.joined(separator: " "),
                             response: reply.isEmpty ? nil : reply), onset: onset)
            run.finish()
        }
    }
}
