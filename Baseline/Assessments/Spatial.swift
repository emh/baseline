import SwiftUI

extension Module {
    static let rotation = Module(
        id: "rotation", name: "Mental Rotation", domain: "Spatial reasoning", symbol: "rotate.3d", seconds: 60,
        instructions: "Imagine turning the left shape to match the right. Choose Same if it fits, or Mirror if you would also have to flip it. You have five seconds per pair.",
        method: "Twelve balanced 2D pairs, with rotations from 45° to 180°. A timeout counts as an error. The task uses flat figures and does not measure 3D rotation directly.",
        reference: "https://www.hedtags.org/hed-resources/hed-task/tasks/hedtsk_mental_rotation.html",
        metrics: [Metric("accuracy", "Accuracy", "%", lower: false), Metric("medianRT", "Median correct time", "ms", lower: true)],
        settings: { ["seconds": $0 ? 20 : 60, "pairMS": 5000] },
        score: { trials in
            var values = ["accuracy": trials.accuracy]
            values["medianRT"] = trials.correctTimes.median
            return values
        }, present: { AnyView(RotationTask(run: $0)) })

    static let tracking = Module(
        id: "tracking", name: "Multiple Object Tracking", domain: "Visual attention", symbol: "circle.hexagongrid", seconds: 60,
        instructions: "Remember the three filled dots. Track them as all eight move. When they stop, tap the three you followed. Tap again to change a selection.",
        method: "Six rounds of 2 s cueing, 4 s motion and 4 s selection. Accuracy is the percentage of all targets selected. Screen size and frame rate influence difficulty.",
        reference: "https://www.hedtags.org/hed-resources/hed-task/tasks/hedtsk_multiple_object_tracking.html",
        metrics: [Metric("accuracy", "Tracking accuracy", "%", lower: false)],
        settings: { ["seconds": $0 ? 20 : 60, "objects": 8, "targets": 3, "motionMS": 4000] },
        score: { trials in
            let hits = trials.reduce(0) { total, trial in
                total + Set(trial.expected.split(separator: ",")).intersection((trial.response ?? "").split(separator: ",")).count
            }
            return ["accuracy": 100 * Double(hits) / Double(max(1, trials.count * 3))]
        }, present: { AnyView(TrackingTask(run: $0)) })
}

extension View {
    func assessmentTask(_ perform: @escaping @MainActor () async throws -> Void) -> some View {
        task { @MainActor in
            do { try await perform() } catch { /* cancelled on interruption or dismissal */ }
        }
    }
}

private struct RotationTask: View {
    let run: Recorder
    @State private var base = 0
    @State private var angle = 45
    @State private var mirrored = false
    @State private var shape = 0
    @State private var answer: String?
    @State private var latency: Double?
    @State private var onset = 0.0
    @State private var ready = false

    var body: some View {
        VStack {
            Spacer()
            HStack(spacing: 4) {
                figure.rotationEffect(.degrees(Double(base)))
                figure.scaleEffect(x: mirrored ? -1 : 1, y: 1).rotationEffect(.degrees(Double(base + angle)))
            }.opacity(ready ? 1 : 0)
            Spacer()
            HStack {
                ForEach(["Same", "Mirror"], id: \.self) { choice in
                    Button {
                        guard ready && answer == nil else { return }
                        latency = (run.elapsed - onset) * 1000
                        answer = choice
                    } label: {
                        Text(choice).font(.headline).frame(maxWidth: .infinity, minHeight: 64)
                    }.buttonStyle(.bordered).tint(answer == choice ? .teal : .primary)
                }
            }
        }
        .assessmentTask {
            var rng = Generator(run.seed)
            let count = Int(run.duration / 5)
            let flips = rng.shuffle((0..<count).map { $0.isMultiple(of: 2) })
            let angles = rng.shuffle((0..<count).map { ($0 % 4 + 1) * 45 })
            for i in 0..<count {
                angle = angles[i]
                base = rng.next(8) * 45
                shape = rng.next(3)
                mirrored = flips[i]
                answer = nil
                latency = nil
                ready = true
                onset = run.elapsed
                try await wait(4.85)
                ready = false
                run.record(Trial(stimulus: "Shape \(shape), \(base)° + \(angle)°", expected: mirrored ? "Mirror" : "Same",
                                 response: answer, latencyMS: latency), onset: onset)
                try await wait(0.15)
            }
            run.finish()
        }
    }

    private var figure: some View {
        Canvas { context, size in
            let unit = size.width / 7
            let patterns = [[1,6,11,16,17,18], [1,2,6,11,16,17,18], [1,6,7,11,16,17,18]]
            for i in patterns[shape] {
                let rect = CGRect(x: CGFloat(i % 5 + 1) * unit, y: CGFloat(i / 5) * unit + 1.5 * unit, width: unit, height: unit)
                context.fill(Path(roundedRect: rect.insetBy(dx: 0.6, dy: 0.6), cornerRadius: 3), with: .foreground)
            }
        }.aspectRatio(1, contentMode: .fit)
    }
}

struct Trajectory {
    let frames: [[CGPoint]]
    let targets: Set<Int>

    init(seed: UInt64) {
        var rng = Generator(seed)
        targets = Set(rng.shuffle(Array(0..<8)).prefix(3))
        var dots = (0..<8).map { i in
            CGPoint(x: 0.14 + Double(i % 4) * 0.24, y: i < 4 ? 0.26 : 0.74)
        }
        var velocity = dots.map { _ in
            let theta = Double(rng.next(360)) * .pi / 180
            return CGPoint(x: cos(theta) * 0.005, y: sin(theta) * 0.005)
        }
        var history = [dots]
        for _ in 0..<240 {
            for i in dots.indices {
                for j in 0..<i {
                    let dx = dots[i].x - dots[j].x, dy = dots[i].y - dots[j].y
                    let d2 = dx * dx + dy * dy
                    let approach = dx * (velocity[i].x - velocity[j].x) + dy * (velocity[i].y - velocity[j].y)
                    if d2 < 0.0225 && approach < 0 {
                        velocity[i].x -= dx * approach / d2
                        velocity[i].y -= dy * approach / d2
                        velocity[j].x += dx * approach / d2
                        velocity[j].y += dy * approach / d2
                    }
                }
            }
            for i in dots.indices {
                if !(0.08...0.92).contains(dots[i].x + velocity[i].x) { velocity[i].x.negate() }
                if !(0.08...0.92).contains(dots[i].y + velocity[i].y) { velocity[i].y.negate() }
                dots[i].x += velocity[i].x
                dots[i].y += velocity[i].y
            }
            history.append(dots)
        }
        frames = history
    }
}

private struct TrackingTask: View {
    let run: Recorder
    @State private var path: Trajectory?
    @State private var onset = 0.0
    @State private var selected = Set<Int>()
    @State private var latency: Double?

    var body: some View {
        TimelineView(.animation(minimumInterval: 1 / 60)) { _ in
            let elapsed = run.elapsed - onset
            VStack(spacing: 20) {
                Text(elapsed < 2 ? "Remember" : elapsed < 6 ? "Follow" : "Select \(selected.count) of 3").font(.title2)
                GeometryReader { geometry in
                    if let path {
                        let dots = path.frames[min(240, max(0, Int((elapsed - 2) * 60)))]
                        let side = geometry.size.width
                        ForEach(dots.indices, id: \.self) { i in
                            let marked = (elapsed < 2 && path.targets.contains(i)) || selected.contains(i)
                            Button {
                                guard run.elapsed - onset >= 6 else { return }
                                if selected.contains(i) { selected.remove(i) }
                                else if selected.count < 3 { selected.insert(i) }
                                latency = (run.elapsed - onset - 6) * 1000
                            } label: {
                                Circle().fill(marked ? Color.primary : Color.clear)
                                    .overlay(Circle().stroke(.primary, lineWidth: 2))
                                    .frame(width: side * 0.095, height: side * 0.095)
                                    .frame(minWidth: 42, minHeight: 42).contentShape(Circle())
                            }.buttonStyle(.plain).accessibilityLabel("Dot \(i + 1)")
                                .position(x: dots[i].x * side, y: dots[i].y * side)
                        }
                    }
                }.aspectRatio(1, contentMode: .fit)
                    .background(.secondary.opacity(0.06), in: .rect(cornerRadius: 20))
            }
        }
        .assessmentTask {
            for i in 0..<Int(run.duration / 10) {
                let seed = run.seed &+ UInt64(i)
                let trajectory = Trajectory(seed: seed)
                path = trajectory
                selected = []
                latency = nil
                onset = run.elapsed
                try await wait(10)
                run.record(Trial(stimulus: "Motion seed \(seed)", expected: list(trajectory.targets),
                                 response: selected.isEmpty ? nil : list(selected), latencyMS: latency), onset: onset)
            }
            run.finish()
        }
    }
    private func list(_ values: Set<Int>) -> String { values.sorted().map(String.init).joined(separator: ",") }
}
