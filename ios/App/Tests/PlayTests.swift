import UIKit
import XCTest

/// Plays the app on Apple's Simulator. `npm run check:iphone` runs it.
final class PlayTests: XCTestCase {
    private var app = XCUIApplication()
    private var page: XCUIElement { app.webViews.firstMatch }
    private var faults: [String] = []
    private var bar: CGFloat = 0 // what Safari's own bar takes at the lower edge

    override func setUp() {
        continueAfterFailure = false
        print("Reduce Motion is \(UIAccessibility.isReduceMotionEnabled ? "on" : "off")")
    }

    /// The first words with the phone's own keyboard, which takes half of the screen: a name, then Go, and the first lesson begins.
    func testWelcome() {
        app.launch()
        let name = page.textFields["Hero name"], keys = app.keyboards.firstMatch
        XCTAssertTrue(name.waitForExistence(timeout: 60), "the welcome never came")
        picture("welcome")
        name.tap()
        XCTAssertTrue(keys.waitForExistence(timeout: 20), "the keyboard never came")
        name.typeText("Mia")
        picture("welcome-with-keys")
        print("AUDIT the name lies at \(name.frame), the keyboard at \(keys.frame)")
        XCTAssertLessThanOrEqual(name.frame.maxY, keys.frame.minY, "the keyboard covers the name")
        name.typeText("\n")
        press("Continue", .button)
        picture("welcome-leads-on")
    }

    /// Like a newcomer: the first lesson, the first puzzle, the first match and its review, with a picture at every station.
    func testFirstVisit() {
        open()
        picture("home")
        turned("home")
        press("Start", .link, begins: true)
        picture("lesson")
        lessonOne()
        picture("camp")
        press("Map", .link)
        picture("academy")
        turned("academy")

        press("Puzzles", .link)
        picture("puzzles")
        firstPuzzle()
        picture("puzzle")
        press("Leave the puzzles", .link)
        press("Profile", .link)
        picture("profile")
        press("Settings", .button)
        picture("settings")
        press("Close", .button)
        press("Open shop", .button, ends: true) // "40 coins. Open shop"
        picture("shop")
        press("Close", .button)

        press("Play", .link)
        wait("Play Pip")
        picture("play")
        press("Play Pip", .button)
        for (from, to) in [("e2", "e4"), ("g1", "f3"), ("d2", "d4")] { move(from, to) }
        myTurn()
        picture("match")
        turned("match")

        // Called away for a moment: the match is still there.
        XCUIDevice.shared.press(.home)
        app.activate()
        myTurn()

        giveUp()
        picture("result")
        press("Look through the game", .link)
        let ready = page.buttons.matching(NSPredicate(format: "label == 'First moment' OR label == 'Done'")).firstMatch
        XCTAssertTrue(ready.waitForExistence(timeout: 60), "the review never came to an end")
        picture("review")

        // A copy of the progress leaves through the phone's own share sheet.
        press("Leave the review", .button)
        press("Settings", .button)
        press("Export", .button)
        opened("share", "identifier IN {'ActivityListView', 'UIActivityContentView'} OR label == 'Save to Files'")
    }

    /// A lesson, a puzzle and a match without a network on a phone that never had one. The match goes on after the app was closed in the middle of it, and at the end all three are still known.
    func testOffline() {
        silence(from: "https://www.apple.com")
        open()
        press("Start", .link, begins: true)
        lessonOne()
        firstPuzzle(by: "Your first puzzle")
        picture("offline-puzzle")
        press("Leave the puzzles", .link)
        press("Play", .link)
        press("Play Pip", .button)
        for (from, to) in [("e2", "e4"), ("g1", "f3")] { move(from, to) }
        myTurn()

        app.terminate()
        app.launch()
        press("Play", .link)
        myTurn()
        picture("offline-match-again")
        giveUp()

        app.terminate()
        app.launch()
        press("Profile", .link)
        let lost = page.links.matching(NSPredicate(format: "label CONTAINS 'You lost in'")).firstMatch
        XCTAssertTrue(lost.waitForExistence(timeout: 20), "the match is gone after a restart")
        picture("offline-profile")
        press("Academy", .link)
        let camp = page.links.matching(NSPredicate(format: "label CONTAINS 'Camp'")).firstMatch
        XCTAssertTrue(camp.waitForExistence(timeout: 20), "the lesson is gone after a restart")
        picture("offline-academy")
    }

    /// The script has just emptied the web view's storage, as iOS may do when the phone runs out of space. The app has a copy of its own.
    func testBroughtBack() {
        app.launch()
        press("Profile", .link)
        wait("1/30 lessons")
        picture("brought-back")
    }

    /// A copy of the progress comes back through the phone's own file picker.
    func testImport() {
        app.launch()
        press("Profile", .link)
        press("Settings", .button)
        press("Import", .button)
        opened("import", "identifier CONTAINS 'DocumentManager' OR label IN {'Browse', 'Recents', 'Choose File'}")
    }

    /// The website in the phone's own browser, where the script has opened it: the first lesson and the first puzzle.
    func testWebsite() {
        XCTAssertTrue(answers("http://localhost:8123"), "the website's server is not there")
        openInSafari()
        picture("safari-home")
        press("Start", .link, begins: true)
        picture("safari-lesson")
        lessonOne()
        firstPuzzle(by: "Your first puzzle")
        picture("safari-puzzle")
    }

    /// The same address again, after its server has gone. Safari kept everything from the first visit.
    func testWebsiteOffline() {
        silence(from: "http://localhost:8123")
        openInSafari()
        press("Profile", .link)
        wait("1/30 lessons")
        press("Play", .link)
        press("Play Pip", .button)
        move("e2", "e4")
        myTurn()
        picture("safari-offline")
    }

    /// What VoiceOver finds on every kind of screen. Apple's own accessibility audit looks at each and must find nothing.
    func testAudit() throws {
        open()
        try look("home")
        press("Puzzles", .link)
        try look("puzzles")
        press("Climb", .link, begins: true)
        try look("puzzle")
        press("Leave the puzzles", .link)
        press("Profile", .link)
        try look("profile")
        press("Settings", .button)
        try look("settings")
        press("Close", .button)
        press("Open shop", .button, ends: true)
        try look("shop")
        press("Close", .button)
        press("Capsule machine", .link, begins: true)
        try look("capsules")
        press("Leave the machine", .link)
        press("Academy", .link)
        try look("academy")
        press("Square names", .link, begins: true)
        try look("lesson")
        press("Leave the lesson", .link)
        press("Openings", .link)
        try look("openings")
        press("Play", .link)
        try look("play")
        press("Play Pip", .button)
        myTurn()
        try look("match")
        XCTAssertEqual(faults, [], "Apple's accessibility audit")
    }

    // MARK: - Stretches of the way

    /// From the first words to the camp. `npm run test:lessons` compares these moves with the lesson.
    private func lessonOne() {
        press("Continue", .button)
        for (from, to) in [("a1", "a6"), ("c1", "f4"), ("d1", "d5"), ("e3", "e4"), ("d3", "f2"), ("e2", "e4")] {
            tap(from)
            tap(to)
            press("Continue", .button)
        }
        wait("Camp built")
    }

    /// `npm run test:ladder` compares these taps with the first puzzle.
    private func firstPuzzle(by way: String = "Climb") {
        press(way, .link, begins: true)
        tap("c1")
        tap("c4")
        wait("Solved")
    }

    /// Pip opens with a check now and then.
    private func myTurn(line: UInt = #line) {
        let found = page.descendants(matching: .any).matching(NSPredicate(format: "label == 'Your move' OR label == 'You are in check'")).firstMatch
        XCTAssertTrue(found.waitForExistence(timeout: 20), "Pip never answered", line: line)
    }

    private func move(_ from: String, _ to: String) {
        myTurn()
        tap(from)
        tap(to)
        let playOn = page.buttons["Play on"] // Bea holds the answer back when the move gives something away
        if playOn.waitForExistence(timeout: 2) { playOn.tap() }
    }

    private func giveUp() {
        press("Resign", .button)
        wait("Keep playing")
        let both = page.buttons.matching(NSPredicate(format: "label == 'Resign'")) // the question may hide the button behind it
        both.element(boundBy: both.count - 1).tap()
        press("Continue", .button)
    }

    // MARK: - Hands and eyes

    /// Without this a test that says "offline" would prove nothing.
    private func silence(from address: String) {
        XCTAssertFalse(answers(address), "\(address) still answers")
    }

    /// Asks without a cache: in one, a server that is gone still answers.
    private func answers(_ address: String) -> Bool {
        let answer = XCTestExpectation(description: "an answer from \(address)")
        URLSession(configuration: .ephemeral).dataTask(with: URL(string: address)!) { _, response, _ in if response != nil { answer.fulfill() } }.resume()
        return XCTWaiter.wait(for: [answer], timeout: 5) == .completed
    }

    private func open() {
        app.launch()
        skipWelcome()
    }

    private func openInSafari() {
        app = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
        bar = 100
        app.activate()
        skipWelcome()
    }

    /// The welcome lies over Home and hides it, but only on the first start.
    private func skipWelcome() {
        let skip = page.buttons["Skip"], home = page.links["Home"]
        for _ in 0..<60 where !skip.exists && !home.exists { Thread.sleep(forTimeInterval: 1) }
        if skip.exists {
            print("AUDIT Skip lies at \(skip.frame) in a window of \(app.frame.size)")
            skip.tap()
        }
        XCTAssertTrue(home.waitForExistence(timeout: 20), "Home never came")
    }

    private func press(_ name: String, _ kind: XCUIElement.ElementType, begins: Bool = false, ends: Bool = false, line: UInt = #line) {
        let how = begins ? "BEGINSWITH" : ends ? "ENDSWITH" : "=="
        let thing = page.descendants(matching: kind).matching(NSPredicate(format: "label \(how) %@", name)).firstMatch
        XCTAssertTrue(thing.waitForExistence(timeout: 20), "\(name) is missing", line: line)
        if tabs.contains(name) { return finger(thing) }
        let home = page.links["Home"], floor = home.exists ? home.frame.minY : app.frame.maxY - bar // below it a finger meets the tab bar or Safari's
        guard thing.frame.midY > floor || thing.frame.maxY < 0 else { return thing.tap() }
        var last = CGFloat.infinity
        while thing.frame.midY > floor - 20, thing.frame.midY < last { // Export lies at the end of a long sheet; a page that has come to its end stands still
            last = thing.frame.midY
            pull(at: thing.frame.minX, by: -0.5)
        }
        for _ in 0..<8 where thing.frame.midY < 40 { pull(at: thing.frame.minX, by: 0.5) } // the Academy opens where the player stands, far down
        finger(thing)
    }

    /// Pulls a page up or down, at its left edge. In the middle the finger can lie on a slider, and higher up on a piece of the board; iOS moves those and not the page.
    private func pull(at x: CGFloat, by part: CGFloat) {
        let from = app.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: part < 0 ? 0.78 : 0.3)).withOffset(CGVector(dx: x - app.frame.minX, dy: 0))
        from.press(forDuration: 0.05, thenDragTo: from.withOffset(CGVector(dx: 0, dy: part * app.frame.height)))
    }

    /// The five below every page. On a page that is scrolled, XCTest finds no place to tap on them, so this taps where a finger would.
    private let tabs: Set = ["Home", "Academy", "Puzzles", "Play", "Profile"]
    private func finger(_ thing: XCUIElement) {
        let at = thing.frame, window = app.frame
        app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: at.midX - window.minX, dy: at.midY - window.minY)).tap()
    }

    /// A square says its name first: "e2, white pawn".
    private func tap(_ square: String, line: UInt = #line) {
        let found = page.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", square + ",")).firstMatch
        XCTAssertTrue(found.waitForExistence(timeout: 20), "square \(square) is missing", line: line)
        found.tap()
    }

    private func wait(_ text: String, line: UInt = #line) {
        let found = page.descendants(matching: .any).matching(NSPredicate(format: "label == %@", text)).firstMatch
        XCTAssertTrue(found.waitForExistence(timeout: 20), "\(text) never came", line: line)
    }

    private func picture(_ name: String) {
        Thread.sleep(forTimeInterval: 1) // until everything has arrived
        keep(XCTAttachment(screenshot: XCUIScreen.main.screenshot()), name)
    }

    /// An iPad is held both ways.
    private func turned(_ name: String) {
        guard UIDevice.current.userInterfaceIdiom == .pad else { return }
        for (way, side) in [(UIDeviceOrientation.landscapeLeft, "-on-its-side"), (.portrait, "-upright-again")] {
            XCUIDevice.shared.orientation = way
            Thread.sleep(forTimeInterval: 1)
            picture(name + side)
        }
    }

    private func look(_ name: String) throws {
        picture("audit-\(name)")
        keep(XCTAttachment(string: page.debugDescription), "voiceover-\(name)")
        guard #available(iOS 17.0, *) else { return }
        let before = faults.count
        try app.performAccessibilityAudit { issue in
            self.faults.append("\(name): \(issue.compactDescription) \(issue.element?.label ?? "")")
            return true // all of them are told at the end, and not only the first
        }
        print("AUDIT \(name): Apple's audit ran and found \(faults.count - before) faults")
    }

    /// The phone's own window, which the app can only ask for.
    private func opened(_ name: String, _ signs: String, line: UInt = #line) {
        let came = app.descendants(matching: .any).matching(NSPredicate(format: signs)).firstMatch.waitForExistence(timeout: 30)
        picture(name)
        if !came { keep(XCTAttachment(string: app.debugDescription), "\(name)-tree") }
        XCTAssertTrue(came, "the phone's window never came: \(name)", line: line)
    }

    private func keep(_ attachment: XCTAttachment, _ name: String) {
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }
}
