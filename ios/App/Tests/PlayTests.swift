import XCTest

/// Plays the app on Apple's Simulator. `npm run check:iphone` runs it.
final class PlayTests: XCTestCase {
    private let app = XCUIApplication()
    private var page: XCUIElement { app.webViews.firstMatch }

    override func setUp() { continueAfterFailure = false }

    /// A puzzle and a match without a network, and the app still knows the player when it is opened again.
    func testOffline() {
        let answer = expectation(description: "an answer from the internet, so this would prove nothing")
        answer.isInverted = true
        URLSession.shared.dataTask(with: URL(string: "https://www.apple.com")!) { _, response, _ in if response != nil { answer.fulfill() } }.resume()
        wait(for: [answer], timeout: 5)

        open()
        press("Puzzles", .link)
        press("Climb", .link, begins: true)
        tap("c1")
        tap("c4")
        wait("Solved")
        picture("offline-puzzle")
        press("Leave the puzzles", .link)

        press("Play", .link)
        press("Play Pip", .button)
        for (from, to) in [("e2", "e4"), ("g1", "f3")] {
            wait("Your move")
            tap(from)
            tap(to)
        }
        wait("Your move")
        giveUp()
        app.terminate()
        app.launch()
        press("Profile", .link)
        XCTAssertTrue(page.staticTexts["Your matches"].waitForExistence(timeout: 15), "the match is gone after a restart")
        picture("offline")
    }

    /// Like a newcomer, with a picture at every station.
    func testFirstVisit() {
        open()
        picture("home")

        press("Academy", .link)
        picture("academy")
        press("Puzzles", .link)
        picture("puzzles")
        press("Profile", .link)
        picture("profile")
        press("Settings", .button)
        picture("settings")
        press("Close", .button)

        // Three moves against the first rival, then the end that every newcomer may choose.
        press("Play", .link)
        picture("play")
        press("Play Pip", .button)
        for (from, to) in [("e2", "e4"), ("g1", "f3"), ("d2", "d4")] {
            wait("Your move")
            tap(from)
            picture("board-\(from)")
            tap(to)
        }
        wait("Your move")
        picture("match")

        // Called away for a moment: the match is still there.
        XCUIDevice.shared.press(.home)
        app.activate()
        wait("Your move")

        giveUp()
        picture("result")
        press("Look through the game", .link)
        wait("First moment", seconds: 60)
        picture("review")
    }

    // MARK: - Hands and eyes

    private func open() {
        app.launch()
        if page.buttons["Skip"].waitForExistence(timeout: 30) { press("Skip") }
    }

    private func press(_ name: String, _ kind: XCUIElement.ElementType = .any, begins: Bool = false, line: UInt = #line) {
        let thing = page.descendants(matching: kind).matching(NSPredicate(format: begins ? "label BEGINSWITH %@" : "label == %@", name)).firstMatch
        XCTAssertTrue(thing.waitForExistence(timeout: 20), "\(name) is missing", line: line)
        thing.tap()
    }

    private func giveUp() {
        press("Resign", .button)
        wait("Keep playing")
        let both = page.buttons.matching(NSPredicate(format: "label == 'Resign'")) // the question may hide the button behind it
        both.element(boundBy: both.count - 1).tap()
        press("Continue", .button)
    }

    /// A square says its name first: "e2, white pawn".
    private func tap(_ square: String, line: UInt = #line) {
        let found = page.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", square + ",")).firstMatch
        XCTAssertTrue(found.waitForExistence(timeout: 20), "square \(square) is missing", line: line)
        found.tap()
    }

    private func wait(_ text: String, seconds: TimeInterval = 20, line: UInt = #line) {
        let found = page.descendants(matching: .any).matching(NSPredicate(format: "label == %@", text)).firstMatch
        XCTAssertTrue(found.waitForExistence(timeout: seconds), "\(text) never came", line: line)
    }

    /// What the screen shows, what VoiceOver finds on it, and what Apple's own accessibility audit says about it (information, not a verdict).
    private func picture(_ name: String) {
        Thread.sleep(forTimeInterval: 0.8) // until everything has arrived
        for kept in [XCTAttachment(screenshot: XCUIScreen.main.screenshot()), XCTAttachment(string: page.debugDescription)] {
            kept.name = name
            kept.lifetime = .keepAlways
            add(kept)
        }
        if #available(iOS 17.0, *) {
            try? app.performAccessibilityAudit { issue in
                print("AUDIT \(name): \(issue.compactDescription) \(issue.element?.label ?? "")")
                return true
            }
        }
    }
}
