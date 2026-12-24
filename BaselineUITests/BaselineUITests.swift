import XCTest

@MainActor
final class BaselineUITests: XCTestCase {
    private func launch() -> XCUIApplication {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launchArguments = ["--in-memory"]
        app.launch()
        return app
    }

    private func tap(_ element: XCUIElement) {
        guard (element.exists || element.waitForExistence(timeout: 5)), element.wait(for: \.isEnabled, toEqual: true, timeout: 3) else {
            print(XCUIApplication().debugDescription)
            XCTFail("Missing \(element)")
            return
        }
        element.tap()
    }

    func testPracticeCompletion() {
        let app = launch()
        tap(app.buttons["Assessment details"])
        tap(app.buttons["Practice"])
        tap(app.buttons["Begin practice"])
        XCTAssertTrue(app.staticTexts["Tap now"].waitForExistence(timeout: 10))
        tap(app.buttons["Tap"])
        XCTAssertTrue(app.staticTexts["Practice complete"].waitForExistence(timeout: 20))
        XCTAssertTrue(app.staticTexts["Excluded from trends."].exists)
        tap(app.buttons["Done"])
        tap(app.tabBars.buttons["Insights"])
        XCTAssertTrue(app.staticTexts["Your first measurement"].waitForExistence(timeout: 6))
    }

    func testDailyLogAndInsights() {
        let app = launch()
        tap(app.buttons["Caffeine"])
        let quantity = app.textFields["Quantity"]
        tap(quantity)
        quantity.typeText("85")
        tap(app.buttons["Save"])
        tap(app.tabBars.buttons["Insights"])
        XCTAssertTrue(app.staticTexts["85 mg"].firstMatch.waitForExistence(timeout: 6))
    }

    func testCreateBatteryAndStart() {
        let app = launch()
        tap(app.tabBars.buttons["Tests"])
        tap(app.buttons["Create battery"])
        let name = app.textFields["Battery name"]
        tap(name)
        name.typeText("Short check")
        tap(app.buttons["Go/No-Go"])
        tap(app.buttons["Save"])
        let battery = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Short check'")).firstMatch
        tap(battery)
        tap(app.buttons["Practice"])
        XCTAssertTrue(app.buttons["Begin practice"].waitForExistence(timeout: 6))
    }

    func testCustomBehaviour() {
        let app = launch()
        tap(app.tabBars.buttons["Log"])
        tap(app.buttons["New behaviour"].firstMatch)
        let name = app.textFields["Behaviour name"]
        tap(name)
        name.typeText("Reading")
        let field = app.textFields["Field name"]
        tap(field)
        field.typeText("Pages")
        tap(app.buttons["Save"])
        tap(app.tabBars.buttons["Today"])
        XCTAssertTrue(app.buttons["Reading"].waitForExistence(timeout: 6))
    }

    func testProtocolAndExperiment() {
        let app = launch()
        tap(app.tabBars.buttons["Experiments"])
        tap(app.buttons["New protocol"])
        let name = app.textFields["Protocol name"]
        tap(name)
        name.typeText("Quiet time")
        tap(app.buttons["Add activity"])
        tap(app.descendants(matching: .any)["Meditation"].firstMatch)
        tap(app.buttons["Save"])
        tap(app.buttons["New experiment"].firstMatch)
        let title = app.textFields["Experiment name"]
        tap(title)
        title.typeText("Attention")
        let hypothesis = app.descendants(matching: .any)["Hypothesis"].firstMatch
        tap(hypothesis)
        hypothesis.typeText("Fewer lapses")
        tap(app.descendants(matching: .any)["Protocol"].firstMatch)
        tap(app.descendants(matching: .any)["Quiet time"].firstMatch)
        let form = app.collectionViews.firstMatch
        for label in ["Daily Check", "Lapses"] {
            let choice = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", label)).firstMatch
            for _ in 0..<6 {
                if choice.exists && choice.isHittable && choice.frame.midY < app.frame.height - 90 { break }
                form.swipeUp(velocity: .slow)
            }
            tap(choice)
            XCTAssertEqual(choice.value as? String, "Selected")
        }
        tap(app.navigationBars.buttons["Start"])
        XCTAssertTrue(app.navigationBars["New experiment"].waitForNonExistence(timeout: 5))
        let today = app.tabBars.buttons["Today"]
        XCTAssertTrue(today.wait(for: \.isHittable, toEqual: true, timeout: 4))
        tap(today)
        let study = app.buttons.matching(NSPredicate(format: "label CONTAINS 'Attention'")).firstMatch
        guard study.waitForExistence(timeout: 5) else {
            print(app.debugDescription)
            XCTFail("Missing experiment on Today")
            return
        }
    }
}
